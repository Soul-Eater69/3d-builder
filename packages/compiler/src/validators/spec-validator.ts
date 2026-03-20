import { WebsiteSpecSchema, type WebsiteSpec } from '@3d-builder/schemas'
import { ZodError } from 'zod'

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

  // Zod schema validation
  const parsed = WebsiteSpecSchema.safeParse(spec)
  if (!parsed.success) {
    const zodErrors = (parsed.error as ZodError).errors
    for (const err of zodErrors) {
      errors.push({
        path: err.path.join('.'),
        message: err.message,
        code: err.code,
      })
    }
    return { valid: false, errors, warnings }
  }

  const data = parsed.data

  // Domain rule validation
  const sections = data.site.sections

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
    if (section.renderMode === 'frame-sequence') {
      if (!section.animation?.frameCount) {
        warnings.push({
          path: `site.sections.${section.id}.animation`,
          message: `Section "${section.id}" uses frame-sequence but has no frameCount`,
          suggestion: 'Set animation.frameCount (recommended: 60-120)',
        })
      }
    }

    // Rule: check for duplicate ids
    const ids = sections.map((s) => s.id)
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
    if (dupes.length > 0) {
      errors.push({
        path: 'site.sections',
        message: `Duplicate section ids: ${dupes.join(', ')}`,
        code: 'duplicate_id',
      })
    }
  }

  // Rule: max frame sections for performance
  const frameSections = sections.filter((s) => s.renderMode === 'frame-sequence')
  if (frameSections.length > 3) {
    warnings.push({
      path: 'site.sections',
      message: `${frameSections.length} frame-sequence sections may impact browser performance`,
      suggestion: 'Consider using parallax or video-background for some sections',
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
