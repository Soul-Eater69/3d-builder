import { Injectable, Logger } from '@nestjs/common'
import { AiService } from './ai.service'
import type { WebsiteSpec } from '@3d-builder/schemas'
import type { RefinementPatch } from '@3d-builder/schemas'

const REFINEMENT_SYSTEM_PROMPT = `You are a website editor assistant. The user wants to modify a website.
Convert their natural language instruction into a structured refinement patch.

Available operations:
- update-section: Modify properties of an existing section
- add-section: Add a new section
- remove-section: Remove a section
- reorder-sections: Change section order
- update-theme: Modify design tokens
- update-meta: Update meta information
- replace-asset: Replace an asset with a new generation prompt

Return a JSON array of patches to apply.

Examples:
- "make the hero darker" → [{"op": "update-theme", "changes": {"backgroundColor": "#050810"}}]
- "move features above about" → [{"op": "reorder-sections", "order": ["hero", "features", "about", "cta"]}]
- "add a testimonials section" → [{"op": "add-section", "section": {...}}]
- "change headline to X" → [{"op": "update-section", "sectionId": "hero", "changes": {"headline": "X"}}]
- "replace hero background with sunset ocean" → [{"op": "replace-asset", "sectionId": "hero", "assetRole": "background", "newPrompt": "cinematic sunset ocean with warm golden light"}]`

@Injectable()
export class RefinementEngineService {
  private readonly logger = new Logger(RefinementEngineService.name)

  constructor(private ai: AiService) {}

  async parseRefinement(
    instruction: string,
    currentSpec: WebsiteSpec
  ): Promise<RefinementPatch[]> {
    this.logger.log(`Parsing refinement: "${instruction}"`)

    const specSummary = JSON.stringify(
      {
        sections: currentSpec.site.sections.map((s) => ({ id: s.id, type: s.type, headline: s.headline })),
        theme: {
          primaryColor: currentSpec.site.theme.primaryColor,
          backgroundColor: currentSpec.site.theme.backgroundColor,
        },
      },
      null,
      2
    )

    const patches = await this.ai.generateJSON<RefinementPatch[]>(
      REFINEMENT_SYSTEM_PROMPT,
      `Current website spec summary:
${specSummary}

User instruction: "${instruction}"

Return array of patches to apply:`,
      { maxTokens: 3000 }
    )

    return Array.isArray(patches) ? patches : [patches]
  }

  applyPatches(spec: WebsiteSpec, patches: RefinementPatch[]): WebsiteSpec {
    let result = JSON.parse(JSON.stringify(spec)) as WebsiteSpec

    for (const patch of patches) {
      result = this.applyPatch(result, patch)
    }

    return result
  }

  private applyPatch(spec: WebsiteSpec, patch: RefinementPatch): WebsiteSpec {
    const { op } = patch

    switch (op) {
      case 'update-section': {
        const idx = spec.site.sections.findIndex((s) => s.id === patch.sectionId)
        if (idx === -1) {
          this.logger.warn(`Section not found: ${patch.sectionId}`)
          return spec
        }
        spec.site.sections[idx] = { ...spec.site.sections[idx], ...patch.changes }
        break
      }

      case 'add-section': {
        const newSection = patch.section
        if (patch.afterSectionId) {
          const idx = spec.site.sections.findIndex((s) => s.id === patch.afterSectionId)
          if (idx !== -1) {
            spec.site.sections.splice(idx + 1, 0, newSection)
          } else {
            spec.site.sections.push(newSection)
          }
        } else {
          spec.site.sections.push(newSection)
        }
        // Re-assign order values
        spec.site.sections = spec.site.sections.map((s, i) => ({ ...s, order: i }))
        break
      }

      case 'remove-section': {
        spec.site.sections = spec.site.sections.filter((s) => s.id !== patch.sectionId)
        spec.site.sections = spec.site.sections.map((s, i) => ({ ...s, order: i }))
        break
      }

      case 'reorder-sections': {
        const ordered = patch.order
          .map((id) => spec.site.sections.find((s) => s.id === id))
          .filter(Boolean) as typeof spec.site.sections
        const remaining = spec.site.sections.filter((s) => !patch.order.includes(s.id))
        spec.site.sections = [...ordered, ...remaining].map((s, i) => ({ ...s, order: i }))
        break
      }

      case 'update-theme': {
        spec.site.theme = { ...spec.site.theme, ...patch.changes } as typeof spec.site.theme
        break
      }

      case 'update-meta': {
        spec.site.meta = { ...spec.site.meta, ...patch.changes }
        break
      }

      case 'replace-asset': {
        // Mark the asset for replacement - actual generation handled by asset orchestrator
        const section = spec.site.sections.find((s) => s.id === patch.sectionId)
        if (section && section.assets) {
          const asset = section.assets.find((a) => a.role === patch.assetRole)
          if (asset) {
            asset.placeholder = `[PENDING: ${patch.newPrompt}]`
          }
        }
        break
      }
    }

    return spec
  }
}
