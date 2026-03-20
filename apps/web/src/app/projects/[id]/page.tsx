'use client'

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useEditorStore } from '@/store/editor.store'
import { EditorLayout } from '@/components/editor/EditorLayout'
import { joinProject, leaveProject, onProjectEvent } from '@/lib/socket'
import toast from 'react-hot-toast'

export default function ProjectEditorPage() {
  const params = useParams()
  const projectId = params.id as string

  const {
    setProjectId,
    setVersionId,
    setSpec,
    updateAssetUrl,
    setGenerating,
    updateProgress,
  } = useEditorStore()

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => api.getProject(projectId),
    refetchInterval: (query) => {
      const data = query.state.data
      return data?.status === 'generating' ? 2000 : false
    },
  })

  // Initialize editor state from project
  useEffect(() => {
    if (!project) return
    setProjectId(project.id)

    if (project.currentVersionId) {
      setVersionId(project.currentVersionId)
    }

    if (project.versions?.[0]?.websiteSpecJson) {
      setSpec(project.versions[0].websiteSpecJson)
    }

    setGenerating(project.status === 'generating')
  }, [project, setProjectId, setVersionId, setSpec, setGenerating])

  // Real-time WebSocket events
  useEffect(() => {
    if (!projectId) return

    joinProject(projectId)

    const unsubscribe = onProjectEvent((event) => {
      if (event.projectId !== projectId) return

      switch (event.type) {
        case 'generation:progress': {
          const payload = event.payload as { stage: string; progress: number; message: string }
          updateProgress({ stage: payload.stage, progress: payload.progress, message: payload.message })
          break
        }
        case 'generation:completed': {
          setGenerating(false)
          toast.success('Website generated!')
          break
        }
        case 'generation:failed': {
          setGenerating(false)
          toast.error('Generation failed. Please try again.')
          break
        }
        case 'asset:ready': {
          const payload = event.payload as { assetId?: string; role?: string; url?: string }
          if (payload.assetId && payload.url) {
            updateAssetUrl(payload.assetId, payload.url)
          }
          break
        }
        case 'refinement:completed': {
          toast.success('Changes applied!')
          break
        }
      }
    })

    return () => {
      unsubscribe()
      leaveProject(projectId)
    }
  }, [projectId, updateProgress, setGenerating, updateAssetUrl])

  if (isLoading) {
    return (
      <div className="h-screen bg-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
          <p className="text-text-secondary text-sm">Loading project...</p>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="h-screen bg-canvas flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-text-primary mb-2">Project not found</h2>
          <a href="/projects" className="text-accent hover:underline text-sm">
            Back to projects
          </a>
        </div>
      </div>
    )
  }

  return <EditorLayout project={project} />
}
