// Re-export shared types from schemas (single source of truth)
export type {
  WebsiteSpec,
  SectionSpec,
  DesignToken,
  AnimationConfig,
  RefinementPatch,
} from '@3d-builder/schemas'

// ─── Domain-only types (not in schema) ─────────────────────────────────────

export type ProjectStatus = 'draft' | 'generating' | 'ready' | 'error' | 'exporting' | 'exported'

export interface Project {
  id: string
  ownerId: string
  name: string
  currentVersionId: string | null
  status: ProjectStatus
  thumbnailUrl: string | null
  createdAt: Date
  updatedAt: Date
}

export interface ProjectVersion {
  id: string
  projectId: string
  websiteSpecJson: Record<string, unknown> // stored as JSON
  sceneConfigJson: SceneConfig | null
  generatedByPrompt: string
  parentVersionId: string | null
  versionNumber: number
  createdAt: Date
}

export interface PromptRevision {
  id: string
  projectId: string
  userPrompt: string
  parsedIntentJson: PromptIntent | null
  refinementType: 'initial' | 'chat' | 'visual' | 'asset-replace'
  createdAt: Date
}

// ─── Intent Types ──────────────────────────────────────────────────────────

export interface PromptIntent {
  domain: string
  style: VisualStyle
  tone: ContentTone
  sections: SectionIntent[]
  colorPalette: string[]
  typography: string
  mood: string
  targetAudience: string
  cta: CtaIntent[]
  motionStyle: MotionStyle
  brandName: string
}

export type VisualStyle = 'cinematic' | 'minimalist' | 'brutalist' | 'neon' | 'organic' | 'corporate' | 'playful'
export type ContentTone = 'professional' | 'casual' | 'bold' | 'elegant' | 'technical' | 'creative'
export type MotionStyle = 'smooth' | 'dramatic' | 'subtle' | 'energetic' | 'cinematic' | 'static'

export type SectionType =
  | 'hero'
  | 'features'
  | 'about'
  | 'testimonials'
  | 'pricing'
  | 'faq'
  | 'cta'
  | 'gallery'
  | 'contact'
  | 'custom'

export type RenderMode =
  | 'static'
  | 'parallax'
  | 'frame-sequence'
  | 'webgl'
  | 'canvas-motion'
  | 'video-background'

export interface SectionIntent {
  type: SectionType
  purpose: string
  content: string[]
  renderMode: RenderMode
}

export interface CtaIntent {
  label: string
  action: string
  style: 'primary' | 'secondary' | 'ghost'
}

// ─── Scene Config (runtime-only, not in IR schema) ─────────────────────────

export interface SceneConfig {
  sections: SectionSceneConfig[]
  preloadAssets: string[]
  performanceBudget: PerformanceBudget
}

export interface SectionSceneConfig {
  sectionId: string
  renderMode: RenderMode
  timeline: TimelineEntry[]
  assetUrls: Record<string, string>
  shaderConfig?: Record<string, unknown>
  frameSequenceConfig?: FrameSequenceConfig
  parallaxConfig?: ParallaxConfig
}

export interface TimelineEntry {
  scrollStart: number
  scrollEnd: number
  property: string
  from: number | string
  to: number | string
  easing: string
}

export interface FrameSequenceConfig {
  frameCount: number
  frameUrls: string[]
  scrubStart: number
  scrubEnd: number
  loop: boolean
}

export interface ParallaxConfig {
  layers: ParallaxLayer[]
  speed: number
}

export interface ParallaxLayer {
  assetUrl: string
  depth: number
  offsetX: number
  offsetY: number
  scale: number
}

export interface PerformanceBudget {
  maxFrameCount: number
  maxTextureSize: number
  maxWebGLObjects: number
  lazyLoadThreshold: number
}
