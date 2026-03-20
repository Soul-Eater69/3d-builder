import { WebsiteSpecSchema } from '@3d-builder/schemas'
import type { ZodError } from 'zod'

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
}

export interface ValidationError {
  path: string
  message: string
  code: string
}

export interface ValidationWarning {
  path: string
  message: string
  suggestion?: string
}

export function validateWebsiteSpec(spec: unknown): ValidationResult {
  const errors: ValidationError[] = []
  const warnings: ValidationWarning[] = []

  // Step 1: Zod schema validation
  const parsed = WebsiteSpecSchema.safeParse(spec)
  if (!parsed.success) {
    for (const err of (parsed.error as ZodError).errors) {
      errors.push({
        path: err.path.join('.'),
        message: err.message,
        code: err.code,
      })
    }
    return { valid: false, errors, warnings }
  }

  const data = parsed.data
  const sections = data.site.sections

  // Step 2: Domain rule validation (separate from schema)

  // Rule: check for duplicate ids (O(n) not O(n²))
  const idCounts = new Map<string, number>()
  for (const section of sections) {
    idCounts.set(section.id, (idCounts.get(section.id) || 0) + 1)
  }
  const dupes = [...idCounts.entries()].filter(([, count]) => count > 1).map(([id]) => id)
  if (dupes.length > 0) {
    errors.push({
      path: 'site.sections',
      message: `Duplicate section ids: ${dupes.join(', ')}`,
      code: 'duplicate_id',
    })
  }

  // Rule: hero must be first if present
  const heroIndex = sections.findIndex((s) => s.type === 'hero')
  if (heroIndex > 0) {
    warnings.push({
      path: 'site.sections',
      message: 'Hero section is not first',
      suggestion: 'Move hero to be the first section for best UX',
    })
  }

  // Rule: frame-sequence needs frameCount
  for (const section of sections) {
    if (section.renderMode === 'frame-sequence' && !section.animation?.frameCount) {
      warnings.push({
        path: `site.sections.${section.id}.animation`,
        message: `Section "${section.id}" uses frame-sequence but has no frameCount`,
        suggestion: 'Set animation.frameCount (recommended: 60-120)',
      })
    }

    // Rule: parallax sections should have parallaxDepth
    if (section.renderMode === 'parallax' && !section.animation?.parallaxDepth) {
      warnings.push({
        path: `site.sections.${section.id}.animation`,
        message: `Section "${section.id}" uses parallax but has no parallaxDepth`,
        suggestion: 'Set animation.parallaxDepth (recommended: 1-5)',
      })
    }
  }

  // Rule: max frame-sequence sections for performance
  const frameSections = sections.filter((s) => s.renderMode === 'frame-sequence')
  if (frameSections.length > 3) {
    warnings.push({
      path: 'site.sections',
      message: `${frameSections.length} frame-sequence sections may impact browser performance`,
      suggestion: 'Consider using parallax or video-background for some sections',
    })
  }

  // Rule: max webgl sections
  const webglSections = sections.filter((s) => s.renderMode === 'webgl')
  if (webglSections.length > 2) {
    warnings.push({
      path: 'site.sections',
      message: `${webglSections.length} WebGL sections will degrade mobile performance`,
      suggestion: 'Limit WebGL to 1-2 sections maximum',
    })
  }

  // Rule: theme contrast check
  const { backgroundColor, textColor } = data.site.theme
  if (backgroundColor === textColor) {
    errors.push({
      path: 'site.theme',
      message: 'backgroundColor and textColor are identical - text will be invisible',
      code: 'zero_contrast',
    })
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}
