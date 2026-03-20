'use client'

import { type ProjectResponse } from '@/lib/api'
import { useEditorStore } from '@/store/editor.store'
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
        <LeftPanel project={project} />

        {/* Center - preview */}
        <PreviewPane projectId={project.id} />

        {/* Right panel - properties, chat */}
        <RightPanel project={project} />
      </div>

      {/* Generation overlay */}
      {isGenerating && <GenerationOverlay />}
    </div>
  )
}
