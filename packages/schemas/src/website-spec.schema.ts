import { z } from 'zod'

// ─── Enums ─────────────────────────────────────────────────────────────────

export const SectionTypeSchema = z.enum([
  'hero',
  'features',
  'about',
  'testimonials',
  'pricing',
  'faq',
  'cta',
  'gallery',
  'contact',
  'custom',
])

export const RenderModeSchema = z.enum([
  'static',
  'parallax',
  'frame-sequence',
  'webgl',
  'canvas-motion',
  'video-background',
])

export const CameraMotionSchema = z.enum([
  'forward-drift',
  'backward-drift',
  'pan-left',
  'pan-right',
  'rotate',
  'zoom-in',
  'zoom-out',
  'static',
])

export const ScrollBehaviorSchema = z.enum(['pin', 'parallax', 'fade', 'slide', 'scrub', 'normal'])

// ─── Design Tokens ──────────────────────────────────────────────────────────

export const TypographyConfigSchema = z.object({
  headingFont: z.string(),
  bodyFont: z.string(),
  scale: z.enum(['compact', 'normal', 'generous']).default('normal'),
})

export const SpacingConfigSchema = z.object({
  sectionPadding: z.string().default('80px'),
  containerMaxWidth: z.string().default('1200px'),
  gridGap: z.string().default('24px'),
})

export const ShadowConfigSchema = z.object({
  sm: z.string(),
  md: z.string(),
  lg: z.string(),
})

export const DesignTokenSchema = z.object({
  palette: z.array(z.string()).min(2).max(8),
  primaryColor: z.string(),
  secondaryColor: z.string(),
  accentColor: z.string(),
  backgroundColor: z.string(),
  textColor: z.string(),
  typography: TypographyConfigSchema,
  spacing: SpacingConfigSchema,
  borderRadius: z.string().default('8px'),
  shadows: ShadowConfigSchema,
})

// ─── Section Components ─────────────────────────────────────────────────────

export const CtaSpecSchema = z.object({
  label: z.string(),
  href: z.string(),
  style: z.enum(['primary', 'secondary', 'ghost']).default('primary'),
  icon: z.string().optional(),
})

export const AssetReferenceSchema = z.object({
  id: z.string(),
  role: z.enum(['hero', 'background', 'icon', 'illustration', 'texture', 'video', 'frames']),
  placeholder: z.string().optional(),
})

export const LayoutConfigSchema = z.object({
  columns: z.number().min(1).max(6).optional(),
  alignment: z.enum(['left', 'center', 'right']).default('center'),
  contentWidth: z.enum(['narrow', 'medium', 'wide', 'full']).default('medium'),
  verticalAlignment: z.enum(['top', 'center', 'bottom']).default('center'),
})

export const AnimationConfigSchema = z.object({
  cameraMotion: CameraMotionSchema.default('static'),
  entranceAnimation: z.string().optional(),
  scrollBehavior: ScrollBehaviorSchema.default('normal'),
  duration: z.number().optional(),
  easing: z.string().optional(),
  parallaxDepth: z.number().min(0).max(10).optional(),
  frameCount: z.number().optional(),
})

export const SectionSpecSchema = z.object({
  id: z.string(),
  type: SectionTypeSchema,
  renderMode: RenderModeSchema,
  order: z.number(),
  headline: z.string().optional(),
  subheadline: z.string().optional(),
  body: z.string().optional(),
  cta: z.array(CtaSpecSchema).optional(),
  assets: z.array(AssetReferenceSchema).optional(),
  layout: LayoutConfigSchema.optional(),
  animation: AnimationConfigSchema.optional(),
  properties: z.record(z.unknown()).optional(),
})

// ─── Meta ───────────────────────────────────────────────────────────────────

export const MetaConfigSchema = z.object({
  title: z.string(),
  description: z.string(),
  keywords: z.array(z.string()),
  ogImage: z.string().optional(),
})

// ─── Website Spec Root ──────────────────────────────────────────────────────

export const WebsiteSpecSchema = z.object({
  schemaVersion: z.literal('1.0'),
  site: z.object({
    name: z.string(),
    tagline: z.string(),
    domain: z.string().optional(),
    theme: DesignTokenSchema,
    meta: MetaConfigSchema,
    sections: z.array(SectionSpecSchema).min(1).max(20),
    globalAnimation: z.object({
      scrollSmoothing: z.boolean().default(true),
      pageTransition: z.string().default('fade'),
    }),
  }),
})

// ─── Refinement Patches ─────────────────────────────────────────────────────

export const RefinementPatchSchema = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('update-section'),
    sectionId: z.string(),
    changes: SectionSpecSchema.partial(),
  }),
  z.object({
    op: z.literal('add-section'),
    section: SectionSpecSchema,
    afterSectionId: z.string().optional(),
  }),
  z.object({
    op: z.literal('remove-section'),
    sectionId: z.string(),
  }),
  z.object({
    op: z.literal('reorder-sections'),
    order: z.array(z.string()),
  }),
  z.object({
    op: z.literal('update-theme'),
    changes: DesignTokenSchema.partial(),
  }),
  z.object({
    op: z.literal('update-meta'),
    changes: MetaConfigSchema.partial(),
  }),
  z.object({
    op: z.literal('replace-asset'),
    sectionId: z.string(),
    assetRole: z.string(),
    newPrompt: z.string(),
  }),
])

export type RefinementPatch = z.infer<typeof RefinementPatchSchema>
export type WebsiteSpec = z.infer<typeof WebsiteSpecSchema>
export type SectionSpec = z.infer<typeof SectionSpecSchema>
export type DesignToken = z.infer<typeof DesignTokenSchema>
export type AnimationConfig = z.infer<typeof AnimationConfigSchema>
