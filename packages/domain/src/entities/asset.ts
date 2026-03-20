export type AssetType = 'image' | 'video' | 'frame-sequence' | 'texture' | 'logo' | 'audio'
export type AssetStatus = 'pending' | 'generating' | 'ready' | 'failed'
export type AssetProvider = 'dalle' | 'stability' | 'runway' | 'replicate' | 'upload' | 'unsplash'

export interface Asset {
  id: string
  projectId: string
  versionId: string | null
  type: AssetType
  role: string
  sourceProvider: AssetProvider
  prompt: string | null
  metadataJson: AssetMetadata
  storageUrl: string | null
  thumbnailUrl: string | null
  status: AssetStatus
  createdAt: Date
  updatedAt: Date
}

export interface AssetMetadata {
  width?: number
  height?: number
  duration?: number
  frameCount?: number
  fileSize?: number
  mimeType?: string
  seed?: number
  modelVersion?: string
  generationParams?: Record<string, unknown>
}

export interface AssetPlan {
  projectId: string
  versionId: string
  assets: PlannedAsset[]
}

export interface PlannedAsset {
  id: string
  role: string
  type: AssetType
  provider: AssetProvider
  prompt: string
  width?: number
  height?: number
  duration?: number
  frameCount?: number
  priority: 'critical' | 'high' | 'normal' | 'low'
  dependsOn?: string[]
}

export interface GeneratedAsset extends Asset {
  status: 'ready'
  storageUrl: string
}
