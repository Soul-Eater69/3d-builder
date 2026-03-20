import { Injectable, Logger } from '@nestjs/common'
import { AiService } from './ai.service'
import { PromptIntelligenceService } from './prompt-intelligence.service'
import type { PromptIntent } from '@3d-builder/domain'
import { WebsiteSpecSchema, type WebsiteSpec } from '@3d-builder/schemas'

const SPEC_SYSTEM_PROMPT = `You are an expert web architect and designer.
Generate a complete WebsiteSpec JSON for a website based on the given prompt intent.

The WebsiteSpec must follow this exact schema:
{
  "schemaVersion": "1.0",
  "site": {
    "name": string,
    "tagline": string,
    "theme": {
      "palette": string[],  // 3-6 hex colors
      "primaryColor": string,
      "secondaryColor": string,
      "accentColor": string,
      "backgroundColor": string,
      "textColor": string,
      "typography": {
        "headingFont": "modern-sans" | "classic-serif" | "mono" | "display" | "elegant" | "geometric",
        "bodyFont": "modern-sans" | "classic-serif" | "mono" | "display" | "elegant" | "geometric",
        "scale": "compact" | "normal" | "generous"
      },
      "spacing": {
        "sectionPadding": string,  // e.g. "100px"
        "containerMaxWidth": string,  // e.g. "1200px"
        "gridGap": string  // e.g. "24px"
      },
      "borderRadius": string,  // e.g. "12px"
      "shadows": {
        "sm": string,
        "md": string,
        "lg": string
      }
    },
    "meta": {
      "title": string,
      "description": string,
      "keywords": string[]
    },
    "sections": [
      {
        "id": string,  // kebab-case unique id
        "type": "hero" | "features" | "about" | "testimonials" | "pricing" | "faq" | "cta" | "gallery" | "contact" | "custom",
        "renderMode": "static" | "parallax" | "frame-sequence" | "webgl" | "canvas-motion" | "video-background",
        "order": number,
        "headline": string,
        "subheadline": string,
        "body": string,
        "cta": [{ "label": string, "href": string, "style": "primary" | "secondary" | "ghost" }],
        "assets": [{ "id": string, "role": "hero" | "background" | "icon" | "illustration" | "texture" | "video" | "frames", "placeholder": string }],
        "layout": { "columns": number, "alignment": "left" | "center" | "right", "contentWidth": "narrow" | "medium" | "wide" | "full" },
        "animation": {
          "cameraMotion": "forward-drift" | "backward-drift" | "pan-left" | "pan-right" | "rotate" | "zoom-in" | "zoom-out" | "static",
          "scrollBehavior": "pin" | "parallax" | "fade" | "slide" | "scrub" | "normal",
          "frameCount": number,
          "parallaxDepth": number
        },
        "properties": {}  // section-specific content
      }
    ],
    "globalAnimation": {
      "scrollSmoothing": boolean,
      "pageTransition": string
    }
  }
}

Rules:
- Hero section should always be first (order: 0) with renderMode based on style (cinematic → frame-sequence or parallax)
- Include 4-8 sections total
- Fill in compelling, real content (no placeholders)
- Choose colors that match the mood
- CTA href should use "#section-id" for internal links or "/" for home
- properties field should contain section-specific data (features array, testimonials array, plans array, etc.)`

@Injectable()
export class WebsiteSpecGeneratorService {
  private readonly logger = new Logger(WebsiteSpecGeneratorService.name)

  constructor(
    private ai: AiService,
    private promptIntelligence: PromptIntelligenceService
  ) {}

  async generate(userPrompt: string, intent: PromptIntent): Promise<WebsiteSpec> {
    this.logger.log(`Generating website spec for: ${intent.brandName}`)

    const intentSummary = `
Brand: ${intent.brandName}
Domain: ${intent.domain}
Style: ${intent.style}
Tone: ${intent.tone}
Mood: ${intent.mood}
Target: ${intent.targetAudience}
Colors: ${intent.colorPalette.join(', ')}
Typography: ${intent.typography}
Motion: ${intent.motionStyle}
Sections needed: ${intent.sections.map((s) => s.type).join(', ')}
CTAs: ${intent.cta.map((c) => c.label).join(', ')}
Original prompt: "${userPrompt}"`

    const raw = await this.ai.generateJSON<WebsiteSpec>(SPEC_SYSTEM_PROMPT, intentSummary, {
      maxTokens: 8000,
    })

    // Validate and parse with Zod
    const parsed = WebsiteSpecSchema.safeParse(raw)
    if (!parsed.success) {
      this.logger.warn('Spec validation failed, attempting repair', parsed.error.issues)
      return this.repairSpec(raw, parsed.error.issues)
    }

    return parsed.data
  }

  private repairSpec(raw: Partial<WebsiteSpec>, issues: Array<{ path: (string | number)[]; message: string }>): WebsiteSpec {
    // Apply minimal repairs to make spec valid
    const repaired = { ...raw } as WebsiteSpec

    // Ensure schemaVersion
    repaired.schemaVersion = '1.0'

    // Ensure sections have required fields
    if (repaired.site?.sections) {
      repaired.site.sections = repaired.site.sections.map((section, i) => ({
        ...section,
        id: section.id || `section-${i}`,
        order: section.order ?? i,
        renderMode: section.renderMode || 'static',
        type: section.type || 'custom',
      }))
    }

    // Re-validate
    const reParsed = WebsiteSpecSchema.safeParse(repaired)
    if (reParsed.success) return reParsed.data

    // If still failing, return a safe default
    this.logger.error('Could not repair spec, returning default', issues)
    return this.getDefaultSpec()
  }

  private getDefaultSpec(): WebsiteSpec {
    return {
      schemaVersion: '1.0',
      site: {
        name: 'My Website',
        tagline: 'Welcome to my website',
        theme: {
          palette: ['#0B1020', '#1a2040', '#FF7A00', '#ffffff'],
          primaryColor: '#FF7A00',
          secondaryColor: '#1a2040',
          accentColor: '#FF9A30',
          backgroundColor: '#0B1020',
          textColor: '#ffffff',
          typography: {
            headingFont: 'modern-sans',
            bodyFont: 'modern-sans',
            scale: 'normal',
          },
          spacing: {
            sectionPadding: '100px',
            containerMaxWidth: '1200px',
            gridGap: '24px',
          },
          borderRadius: '8px',
          shadows: {
            sm: '0 1px 3px rgba(0,0,0,0.3)',
            md: '0 4px 12px rgba(0,0,0,0.4)',
            lg: '0 8px 32px rgba(0,0,0,0.5)',
          },
        },
        meta: {
          title: 'My Website',
          description: 'Welcome to my website',
          keywords: ['website', 'web'],
        },
        sections: [
          {
            id: 'hero',
            type: 'hero',
            renderMode: 'parallax',
            order: 0,
            headline: 'Welcome to Our World',
            subheadline: 'Building something amazing',
            cta: [{ label: 'Get Started', href: '#features', style: 'primary' }],
          },
          {
            id: 'features',
            type: 'features',
            renderMode: 'static',
            order: 1,
            headline: 'Why Choose Us',
          },
        ],
        globalAnimation: {
          scrollSmoothing: true,
          pageTransition: 'fade',
        },
      },
    }
  }
}
