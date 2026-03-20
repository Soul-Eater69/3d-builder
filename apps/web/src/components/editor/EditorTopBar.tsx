'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import {
  Layers,
  ChevronLeft,
  Monitor,
  Tablet,
  Smartphone,
  Download,
  Eye,
  Code2,
  LayoutTemplate,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useEditorStore } from '@/store/editor.store'
import { api, type ProjectResponse } from '@/lib/api'

interface Props {
  project: ProjectResponse
}

export function EditorTopBar({ project }: Props) {
  const router = useRouter()
  const qc = useQueryClient()
  const { editorMode, setEditorMode, previewDevice, setPreviewDevice, isSaving } = useEditorStore()
  const [showExportMenu, setShowExportMenu] = useState(false)

  const exportMutation = useMutation({
    mutationFn: (type: 'static' | 'nextjs' | 'zip') => api.exportProject(project.id, type),
    onSuccess: (data) => {
      toast.success(`Exported ${data.fileCount} files as ${data.type}`)
      // Trigger download
      const blob = new Blob([JSON.stringify(data.files, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}-export.json`
      a.click()
      URL.revokeObjectURL(url)
    },
    onError: () => toast.error('Export failed'),
  })

  const deviceOptions = [
    { id: 'desktop', icon: Monitor, label: 'Desktop' },
    { id: 'tablet', icon: Tablet, label: 'Tablet' },
    { id: 'mobile', icon: Smartphone, label: 'Mobile' },
  ] as const

  const modeOptions = [
    { id: 'preview', icon: Eye, label: 'Preview' },
    { id: 'visual', icon: LayoutTemplate, label: 'Visual' },
    { id: 'code', icon: Code2, label: 'Code' },
  ] as const

  return (
    <div className="h-12 flex items-center px-3 gap-3 border-b border-panel-border bg-canvas-50 shrink-0">
      {/* Logo + Back */}
      <div className="flex items-center gap-2 mr-2">
        <a href="/" className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <Layers className="w-3.5 h-3.5 text-white" />
        </a>
        <button
          onClick={() => router.push('/projects')}
          className="flex items-center gap-1 text-text-secondary hover:text-text-primary text-xs transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Projects
        </button>
      </div>

      {/* Project name */}
      <div className="text-text-primary text-sm font-medium truncate max-w-48">
        {project.name}
      </div>

      {/* Status indicator */}
      {isSaving && (
        <div className="flex items-center gap-1.5 text-text-muted text-xs">
          <Loader2 className="w-3 h-3 animate-spin" />
          Saving...
        </div>
      )}

      <div className="flex-1" />

      {/* Editor mode switcher */}
      <div className="flex items-center gap-1 bg-canvas-100 rounded-lg p-1">
        {modeOptions.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setEditorMode(id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
              editorMode === id
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            title={label}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:block">{label}</span>
          </button>
        ))}
      </div>

      {/* Device picker */}
      <div className="flex items-center gap-1 bg-canvas-100 rounded-lg p-1">
        {deviceOptions.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setPreviewDevice(id)}
            className={`p-1.5 rounded-md transition-all ${
              previewDevice === id
                ? 'bg-accent text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
            title={label}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>

      {/* Preview external */}
      <a
        href={api.getPreviewUrl(project.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-panel transition-all"
        title="Open preview in new tab"
      >
        <ExternalLink className="w-4 h-4" />
      </a>

      {/* Export */}
      <div className="relative">
        <button
          onClick={() => setShowExportMenu(!showExportMenu)}
          disabled={exportMutation.isPending}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-200 text-white text-xs font-medium transition-all"
        >
          {exportMutation.isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          Export
        </button>

        {showExportMenu && (
          <div className="absolute right-0 top-full mt-1 w-44 glass rounded-xl py-1 shadow-xl z-50 border border-panel-border animate-slide-up">
            {[
              { type: 'static' as const, label: 'Static HTML', desc: 'Single index.html' },
              { type: 'nextjs' as const, label: 'Next.js Project', desc: 'Full React app' },
              { type: 'zip' as const, label: 'ZIP Bundle', desc: 'All formats' },
            ].map(({ type, label, desc }) => (
              <button
                key={type}
                onClick={() => {
                  exportMutation.mutate(type)
                  setShowExportMenu(false)
                }}
                className="w-full px-3 py-2.5 text-left hover:bg-panel-hover transition-colors"
              >
                <div className="text-text-primary text-xs font-medium">{label}</div>
                <div className="text-text-muted text-xs">{desc}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
