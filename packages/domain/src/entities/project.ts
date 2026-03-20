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
  websiteSpecJson: WebsiteSpec
  sceneConfigJson: SceneConfig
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

// ─── Website Spec ──────────────────────────────────────────────────────────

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

export interface DesignToken {
  palette: string[]
  primaryColor: string
  secondaryColor: string
  accentColor: string
  backgroundColor: string
  textColor: string
  typography: TypographyConfig
  spacing: SpacingConfig
  borderRadius: string
  shadows: ShadowConfig
}

export interface TypographyConfig {
  headingFont: string
  bodyFont: string
  scale: 'compact' | 'normal' | 'generous'
}

export interface SpacingConfig {
  sectionPadding: string
  containerMaxWidth: string
  gridGap: string
}

export interface ShadowConfig {
  sm: string
  md: string
  lg: string
}

export interface SectionSpec {
  id: string
  type: SectionType
  renderMode: RenderMode
  order: number
  headline?: string
  subheadline?: string
  body?: string
  cta?: CtaSpec[]
  assets?: AssetReference[]
  layout?: LayoutConfig
  animation?: AnimationConfig
  properties?: Record<string, unknown>
}

export interface CtaSpec {
  label: string
  href: string
  style: 'primary' | 'secondary' | 'ghost'
  icon?: string
}

export interface AssetReference {
  id: string
  role: 'hero' | 'background' | 'icon' | 'illustration' | 'texture' | 'video' | 'frames'
  placeholder?: string
}

export interface LayoutConfig {
  columns?: number
  alignment?: 'left' | 'center' | 'right'
  contentWidth?: 'narrow' | 'medium' | 'wide' | 'full'
  verticalAlignment?: 'top' | 'center' | 'bottom'
}

export interface AnimationConfig {
  cameraMotion?: CameraMotion
  entranceAnimation?: string
  scrollBehavior?: ScrollBehavior
  duration?: number
  easing?: string
  parallaxDepth?: number
  frameCount?: number
}

export type CameraMotion =
  | 'forward-drift'
  | 'backward-drift'
  | 'pan-left'
  | 'pan-right'
  | 'rotate'
  | 'zoom-in'
  | 'zoom-out'
  | 'static'

export type ScrollBehavior = 'pin' | 'parallax' | 'fade' | 'slide' | 'scrub' | 'normal'

export interface WebsiteSpec {
  schemaVersion: '1.0'
  site: {
    name: string
    tagline: string
    domain?: string
    theme: DesignToken
    meta: MetaConfig
    sections: SectionSpec[]
    globalAnimation: {
      scrollSmoothing: boolean
      pageTransition: string
    }
  }
}

export interface MetaConfig {
  title: string
  description: string
  keywords: string[]
  ogImage?: string
}

// ─── Scene Config ──────────────────────────────────────────────────────────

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
  webglConfig?: WebGLConfig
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

export interface WebGLConfig {
  scene: string
  camera: string
  lights: unknown[]
  objects: unknown[]
}

export interface PerformanceBudget {
  maxFrameCount: number
  maxTextureSize: number
  maxWebGLObjects: number
  lazyLoadThreshold: number
}
