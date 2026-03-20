'use client'

import { type ProjectResponse } from '@/lib/api'
import { useEditorStore } from '@/store/editor.store'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { EditorTopBar } from './EditorTopBar'
import { LeftPanel } from './LeftPanel'
import { PreviewPane } from './PreviewPane'
import { RightPanel } from './RightPanel'
import { GenerationOverlay } from './GenerationOverlay'

interface Props {
  project: ProjectResponse
}

export function EditorLayout({ project }: Props) {
  const { isGenerating } = useEditorStore()

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-canvas">
      {/* Top bar */}
      <EditorTopBar project={project} />

      {/* Main editor area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left panel - layers, assets */}
        <ErrorBoundary>
          <LeftPanel project={project} />
        </ErrorBoundary>

        {/* Center - preview */}
        <ErrorBoundary>
          <PreviewPane projectId={project.id} />
        </ErrorBoundary>

        {/* Right panel - properties, chat */}
        <ErrorBoundary>
          <RightPanel project={project} />
        </ErrorBoundary>
      </div>

      {/* Generation overlay */}
      {isGenerating && <GenerationOverlay />}
    </div>
  )
}
