import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export type EditorPanel = 'layers' | 'assets' | 'chat' | 'code' | 'versions'
export type EditorMode = 'preview' | 'visual' | 'spec' | 'code'

export interface GenerationProgress {
  stage: string
  progress: number
  message: string
}

export interface EditorState {
  // Project
  projectId: string | null
  versionId: string | null

  // Current spec (draft state)
  spec: Record<string, unknown> | null
  assetUrls: Record<string, string>

  // UI State
  activePanel: EditorPanel
  editorMode: EditorMode
  selectedSectionId: string | null
  isGenerating: boolean
  generationProgress: GenerationProgress | null
  isSaving: boolean

  // Chat
  chatMessages: ChatMessage[]
  chatInput: string

  // Preview
  previewScale: number
  previewDevice: 'desktop' | 'tablet' | 'mobile'

  // Actions
  setProjectId: (id: string) => void
  setVersionId: (id: string) => void
  setSpec: (spec: Record<string, unknown>) => void
  updateAssetUrl: (assetId: string, url: string) => void
  setActivePanel: (panel: EditorPanel) => void
  setEditorMode: (mode: EditorMode) => void
  setSelectedSection: (id: string | null) => void
  setGenerating: (generating: boolean, progress?: GenerationProgress) => void
  updateProgress: (progress: GenerationProgress) => void
  setSaving: (saving: boolean) => void
  addChatMessage: (msg: ChatMessage) => void
  setChatInput: (input: string) => void
  setPreviewScale: (scale: number) => void
  setPreviewDevice: (device: 'desktop' | 'tablet' | 'mobile') => void
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  patches?: unknown[]
}

export const useEditorStore = create<EditorState>()(
  devtools(
    (set) => ({
      // Initial state
      projectId: null,
      versionId: null,
      spec: null,
      assetUrls: {},
      activePanel: 'layers',
      editorMode: 'preview',
      selectedSectionId: null,
      isGenerating: false,
      generationProgress: null,
      isSaving: false,
      chatMessages: [],
      chatInput: '',
      previewScale: 1,
      previewDevice: 'desktop',

      // Actions
      setProjectId: (id) => set({ projectId: id }),
      setVersionId: (id) => set({ versionId: id }),
      setSpec: (spec) => set({ spec }),
      updateAssetUrl: (assetId, url) =>
        set((state) => ({ assetUrls: { ...state.assetUrls, [assetId]: url } })),
      setActivePanel: (activePanel) => set({ activePanel }),
      setEditorMode: (editorMode) => set({ editorMode }),
      setSelectedSection: (selectedSectionId) => set({ selectedSectionId }),
      setGenerating: (isGenerating, progress) =>
        set({ isGenerating, generationProgress: progress || null }),
      updateProgress: (generationProgress) => set({ generationProgress }),
      setSaving: (isSaving) => set({ isSaving }),
      addChatMessage: (msg) =>
        set((state) => ({ chatMessages: [...state.chatMessages, msg] })),
      setChatInput: (chatInput) => set({ chatInput }),
      setPreviewScale: (previewScale) => set({ previewScale }),
      setPreviewDevice: (previewDevice) => set({ previewDevice }),
    }),
    { name: 'editor-store' }
  )
)
