import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Anthropic from '@anthropic-ai/sdk'

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name)
  private readonly client: Anthropic

  constructor(private config: ConfigService) {
    this.client = new Anthropic({
      apiKey: this.config.get('ANTHROPIC_API_KEY') || '',
    })
  }

  async generateText(
    systemPrompt: string,
    userPrompt: string,
    options: { maxTokens?: number; temperature?: number } = {}
  ): Promise<string> {
    const { maxTokens = 4096, temperature = 0.7 } = options

    try {
      const message = await this.client.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      })

      const content = message.content[0]
      if (content.type !== 'text') throw new Error('Unexpected response type')
      return content.text
    } catch (error) {
      this.logger.error('AI generation failed', error)
      throw error
    }
  }

  async generateJSON<T>(
    systemPrompt: string,
    userPrompt: string,
    options: { maxTokens?: number } = {}
  ): Promise<T> {
    const text = await this.generateText(
      systemPrompt + '\n\nIMPORTANT: Respond ONLY with valid JSON. No markdown, no explanation.',
      userPrompt,
      { maxTokens: options.maxTokens || 8192 }
    )

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/)
    if (!jsonMatch) {
      this.logger.error('No JSON found in response', text)
      throw new Error('AI response did not contain valid JSON')
    }

    try {
      return JSON.parse(jsonMatch[0]) as T
    } catch (err) {
      this.logger.error('Failed to parse AI JSON response', text)
      throw new Error('Failed to parse AI response as JSON')
    }
  }

  async streamText(
    systemPrompt: string,
    userPrompt: string,
    onChunk: (chunk: string) => void
  ): Promise<string> {
    let fullText = ''

    const stream = this.client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 8192,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        fullText += event.delta.text
        onChunk(event.delta.text)
      }
    }

    return fullText
  }
}
