const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error(err.message || `Request failed: ${res.status}`)
  }

  return res.json()
}

export interface ProjectResponse {
  id: string
  name: string
  status: string
  thumbnailUrl: string | null
  currentVersionId: string | null
  createdAt: string
  updatedAt: string
  versions?: VersionResponse[]
  assets?: AssetResponse[]
  promptRevisions?: PromptRevisionResponse[]
}

export interface VersionResponse {
  id: string
  projectId: string
  websiteSpecJson: Record<string, unknown>
  generatedByPrompt: string
  versionNumber: number
  createdAt: string
}

export interface AssetResponse {
  id: string
  type: string
  role: string
  storageUrl: string | null
  status: string
}

export interface PromptRevisionResponse {
  id: string
  userPrompt: string
  refinementType: string
  createdAt: string
}

export interface GenerationResponse {
  projectId: string
  versionId: string
  status: string
  spec?: Record<string, unknown>
}

export const api = {
  // Projects
  getProjects: () => request<ProjectResponse[]>('/projects'),

  getProject: (id: string) => request<ProjectResponse>(`/projects/${id}`),

  createProject: (prompt: string, brandColors?: string[]) =>
    request<GenerationResponse>('/projects/create-and-generate', {
      method: 'POST',
      body: JSON.stringify({ prompt, brandColors }),
    }),

  deleteProject: (id: string) =>
    request<void>(`/projects/${id}`, { method: 'DELETE' }),

  // Generation
  generate: (projectId: string, prompt: string, brandColors?: string[]) =>
    request<GenerationResponse>(`/projects/${projectId}/generate`, {
      method: 'POST',
      body: JSON.stringify({ prompt, brandColors }),
    }),

  refine: (projectId: string, instruction: string, versionId: string) =>
    request<GenerationResponse>(`/projects/${projectId}/refine`, {
      method: 'POST',
      body: JSON.stringify({ instruction, versionId }),
    }),

  // Export
  getPreviewUrl: (projectId: string) => `${API_BASE}/api/projects/${projectId}/preview`,

  exportProject: (projectId: string, type: 'static' | 'nextjs' | 'zip') =>
    request<{ type: string; files: Record<string, string>; fileCount: number }>(
      `/projects/${projectId}/export`,
      {
        method: 'POST',
        body: JSON.stringify({ type }),
      }
    ),

  // Versions
  getVersions: (projectId: string) =>
    request<VersionResponse[]>(`/projects/${projectId}/versions`),

  // Assets
  getAssets: (projectId: string) =>
    request<AssetResponse[]>(`/projects/${projectId}/assets`),
}
