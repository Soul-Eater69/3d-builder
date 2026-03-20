import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface OpenAIChoice {
  message: { role: string; content: string | null }
  finish_reason: string
}

interface OpenAIResponse {
  choices: OpenAIChoice[]
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
}

interface OpenAIStreamChunk {
  choices: Array<{ delta: { content?: string }; finish_reason: string | null }>
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name)
  private readonly apiKey: string
  private readonly model: string
  private readonly baseUrl: string

  constructor(private config: ConfigService) {
    this.apiKey = this.config.get('OPENAI_API_KEY') || ''
    this.model = this.config.get('OPENAI_MODEL') || 'gpt-4o'
    this.baseUrl = this.config.get('OPENAI_BASE_URL') || 'https://api.openai.com/v1'

    if (!this.apiKey) {
      this.logger.warn('OPENAI_API_KEY not set — AI features will not work')
    }
  }

  async generateText(
    systemPrompt: string,
    userPrompt: string,
    options: { maxTokens?: number; temperature?: number } = {}
  ): Promise<string> {
    const { maxTokens = 4096, temperature = 0.7 } = options

    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY is not configured')
    }

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 120_000) // 2 min timeout

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: maxTokens,
          temperature,
        }),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorBody = await response.text().catch(() => 'unknown error')
        this.logger.error(`OpenAI API error ${response.status}: ${errorBody.slice(0, 200)}`)
        throw new Error(`OpenAI API returned ${response.status}`)
      }

      const data = (await response.json()) as OpenAIResponse

      if (!data.choices?.length || !data.choices[0].message?.content) {
        this.logger.error('OpenAI returned empty response', JSON.stringify(data).slice(0, 200))
        throw new Error('AI returned an empty response')
      }

      return data.choices[0].message.content
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('AI request timed out after 120s')
      }
      throw error
    } finally {
      clearTimeout(timeout)
    }
  }

  async generateJSON<T>(
    systemPrompt: string,
    userPrompt: string,
    options: { maxTokens?: number } = {}
  ): Promise<T> {
    const text = await this.generateText(
      systemPrompt +
        '\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown code fences, no explanation, no text before or after the JSON.',
      userPrompt,
      { maxTokens: options.maxTokens || 8192, temperature: 0.5 }
    )

    // Extract JSON from response (handles markdown fences and surrounding text)
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/)

    if (!jsonMatch) {
      this.logger.error(`No JSON found in AI response: ${text.slice(0, 300)}`)
      throw new Error('AI response did not contain valid JSON')
    }

    const jsonStr = jsonMatch[1] || jsonMatch[0]

    try {
      return JSON.parse(jsonStr) as T
    } catch (err) {
      this.logger.error(`Failed to parse AI JSON: ${jsonStr.slice(0, 300)}`)
      throw new Error('Failed to parse AI response as JSON')
    }
  }

  async streamText(
    systemPrompt: string,
    userPrompt: string,
    onChunk: (chunk: string) => void
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY is not configured')
    }

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 8192,
        stream: true,
      }),
    })

    if (!response.ok || !response.body) {
      throw new Error(`OpenAI stream failed: ${response.status}`)
    }

    let fullText = ''
    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter((line) => line.startsWith('data: '))

        for (const line of lines) {
          const data = line.slice(6).trim()
          if (data === '[DONE]') break

          try {
            const parsed = JSON.parse(data) as OpenAIStreamChunk
            const content = parsed.choices?.[0]?.delta?.content
            if (content) {
              fullText += content
              onChunk(content)
            }
          } catch {
            // Skip malformed chunks
          }
        }
      }
    } finally {
      reader.releaseLock()
    }

    return fullText
  }
}
