import { Injectable, Logger } from '@nestjs/common'
import { AiService } from './ai.service'
import type { PromptIntent } from '@3d-builder/domain'

const INTENT_SYSTEM_PROMPT = `You are an expert web designer and brand strategist.
Your job is to analyze a user's website description and extract structured intent.

Extract:
- domain: The business/product category (e.g. "SaaS", "E-commerce", "Portfolio", "Restaurant")
- style: Visual style (cinematic | minimalist | brutalist | neon | organic | corporate | playful)
- tone: Content tone (professional | casual | bold | elegant | technical | creative)
- mood: Emotional atmosphere (e.g. "futuristic", "warm", "mysterious", "energetic")
- targetAudience: Who the site is for
- brandName: The name of the brand/product (infer from prompt or use "Brand")
- colorPalette: Array of 3-5 hex colors that fit the aesthetic
- typography: Font style (modern-sans | classic-serif | mono | display | elegant | geometric)
- motionStyle: Animation feel (smooth | dramatic | subtle | energetic | cinematic | static)
- sections: Array of sections needed with their type, purpose, content ideas, and renderMode
- cta: Main calls-to-action

Section types: hero, features, about, testimonials, pricing, faq, cta, gallery, contact
Render modes: static, parallax, frame-sequence, webgl, canvas-motion, video-background

For cinematic/dramatic styles, use frame-sequence or parallax for hero.
For minimal styles, use static or parallax.`

const CONTENT_SYSTEM_PROMPT = `You are an expert copywriter specializing in web copy.
Generate compelling, conversion-focused website copy based on the brand brief.
Keep headlines punchy (under 8 words). Subheadlines should explain value clearly.
Body text should be concise and benefit-focused.`

@Injectable()
export class PromptIntelligenceService {
  private readonly logger = new Logger(PromptIntelligenceService.name)

  constructor(private ai: AiService) {}

  async extractIntent(userPrompt: string, brandContext?: { colors?: string[]; name?: string }): Promise<PromptIntent> {
    this.logger.log(`Extracting intent from: "${userPrompt.slice(0, 50)}..."`)

    const contextStr = brandContext
      ? `\n\nBrand context: name="${brandContext.name || 'unknown'}", colors=${JSON.stringify(brandContext.colors || [])}`
      : ''

    const intent = await this.ai.generateJSON<PromptIntent>(
      INTENT_SYSTEM_PROMPT,
      `Analyze this website prompt and return structured intent JSON:\n\n"${userPrompt}"${contextStr}`,
      { maxTokens: 3000 }
    )

    // Apply brand colors override if provided
    if (brandContext?.colors?.length) {
      intent.colorPalette = brandContext.colors
    }

    if (brandContext?.name) {
      intent.brandName = brandContext.name
    }

    return intent
  }

  async generateSectionContent(
    sectionType: string,
    intent: PromptIntent
  ): Promise<Record<string, unknown>> {
    const prompt = `Generate content for a "${sectionType}" section for:
Brand: ${intent.brandName}
Domain: ${intent.domain}
Tone: ${intent.tone}
Target audience: ${intent.targetAudience}

Return JSON with appropriate fields for this section type (headline, subheadline, body, features, testimonials, plans, etc.)`

    return this.ai.generateJSON<Record<string, unknown>>(
      CONTENT_SYSTEM_PROMPT,
      prompt,
      { maxTokens: 2000 }
    )
  }
}
