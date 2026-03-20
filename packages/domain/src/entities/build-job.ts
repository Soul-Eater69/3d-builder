export type BuildJobType =
  | 'prompt-analysis'
  | 'spec-generation'
  | 'image-generation'
  | 'video-generation'
  | 'frame-extraction'
  | 'preview-build'
  | 'export-build'
  | 'publish'

export type BuildJobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface BuildJob {
  id: string
  projectId: string
  versionId: string | null
  jobType: BuildJobType
  provider: string | null
  inputJson: Record<string, unknown>
  outputJson: Record<string, unknown> | null
  status: BuildJobStatus
  error: string | null
  progress: number
  retryCount: number
  idempotencyKey: string
  parentJobId: string | null
  startedAt: Date | null
  completedAt: Date | null
  createdAt: Date
}

export interface ExportBundle {
  id: string
  projectId: string
  versionId: string
  exportType: 'static' | 'nextjs' | 'zip' | 'component'
  storageUrl: string | null
  checksum: string | null
  metadata: ExportMetadata
  status: 'pending' | 'building' | 'ready' | 'failed'
  createdAt: Date
}

export interface ExportMetadata {
  fileCount: number
  totalSize: number
  buildDuration: number
  framework: string
  includesAssets: boolean
}
