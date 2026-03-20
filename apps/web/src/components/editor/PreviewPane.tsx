'use client'

import { useEffect, useRef } from 'react'
import { useEditorStore } from '@/store/editor.store'
import { api } from '@/lib/api'
import { Monitor, Tablet, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  projectId: string
}

const DEVICE_SIZES = {
  desktop: { width: '100%', maxWidth: '100%', label: 'Desktop' },
  tablet: { width: '768px', maxWidth: '768px', label: 'iPad' },
  mobile: { width: '375px', maxWidth: '375px', label: 'iPhone 14' },
}

export function PreviewPane({ projectId }: Props) {
  const { previewDevice, spec, editorMode, generationProgress } = useEditorStore()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const deviceConfig = DEVICE_SIZES[previewDevice]

  // Reload preview when spec changes
  useEffect(() => {
    if (iframeRef.current && spec) {
      const iframe = iframeRef.current
      const currentSrc = iframe.src
      // Force reload
      iframe.src = ''
      requestAnimationFrame(() => {
        iframe.src = currentSrc
      })
    }
  }, [spec])

  if (editorMode === 'code') {
    return <CodeView projectId={projectId} />
  }

  if (editorMode === 'spec') {
    return <SpecView />
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-canvas-200">
      {/* Preview toolbar */}
      <div className="h-9 flex items-center justify-center gap-4 border-b border-panel-border bg-canvas-50 shrink-0">
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-canvas-100 border border-panel-border">
          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
          <div className="w-px h-4 bg-panel-border mx-1" />
          <span className="text-text-muted text-xs font-mono">
            {api.getPreviewUrl(projectId).replace('http://localhost:4000', '')}
          </span>
        </div>
        <span className="text-text-muted text-xs">{deviceConfig.label}</span>
      </div>

      {/* Preview area */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-auto p-4"
        style={{ background: '#0A0E1A' }}
      >
        <div
          className={cn(
            'relative transition-all duration-300 shadow-2xl',
            previewDevice !== 'desktop' && 'rounded-2xl overflow-hidden border-4 border-canvas-200'
          )}
          style={{
            width: deviceConfig.width,
            maxWidth: deviceConfig.maxWidth,
            height: previewDevice === 'desktop' ? '100%' : '667px',
            flex: previewDevice === 'desktop' ? '1' : 'none',
          }}
        >
          {spec ? (
            <iframe
              ref={iframeRef}
              src={api.getPreviewUrl(projectId)}
              className="w-full h-full border-0"
              title="Website Preview"
              sandbox="allow-scripts allow-same-origin"
            />
          ) : (
            <EmptyPreview />
          )}
        </div>
      </div>
    </div>
  )
}

function EmptyPreview() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-canvas text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
        <Monitor className="w-8 h-8 text-accent/50" />
      </div>
      <h3 className="text-text-primary font-semibold mb-2">No preview yet</h3>
      <p className="text-text-secondary text-sm max-w-xs">
        Generate a website from the prompt below to see it here
      </p>
    </div>
  )
}

function CodeView({ projectId }: { projectId: string }) {
  const { spec } = useEditorStore()

  return (
    <div className="flex-1 overflow-auto bg-canvas p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-green-400" />
          <span className="text-text-secondary text-xs font-mono">website-spec.json</span>
        </div>
        <pre className="text-green-400 text-sm font-mono leading-relaxed bg-canvas-50 rounded-xl p-6 overflow-auto border border-panel-border">
          {spec ? JSON.stringify(spec, null, 2) : '// Generate a website to see the spec'}
        </pre>
      </div>
    </div>
  )
}

function SpecView() {
  const { spec } = useEditorStore()
  const sections = (spec as any)?.site?.sections ?? []

  return (
    <div className="flex-1 overflow-auto bg-canvas p-6">
      <div className="max-w-2xl mx-auto space-y-4">
        <h2 className="text-text-primary font-semibold text-lg">Website Specification</h2>
        {sections.map((section: any) => (
          <div key={section.id} className="glass rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-accent/20 text-accent text-xs font-medium">{section.type}</span>
              <span className="text-text-muted text-xs">{section.renderMode}</span>
            </div>
            {section.headline && <h3 className="text-text-primary font-medium">{section.headline}</h3>}
            {section.subheadline && <p className="text-text-secondary text-sm">{section.subheadline}</p>}
            {section.cta?.length > 0 && (
              <div className="flex gap-2">
                {section.cta.map((c: any, i: number) => (
                  <span key={i} className="px-2 py-1 rounded border border-panel-border text-text-secondary text-xs">
                    {c.label} ({c.style})
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
