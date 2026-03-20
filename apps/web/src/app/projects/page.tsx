'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Plus, Trash2, ExternalLink, Layers, Globe, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { api, type ProjectResponse } from '@/lib/api'
import { formatDistanceToNow } from '@/lib/utils'

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-text-muted/20 text-text-muted',
  generating: 'bg-yellow-500/20 text-yellow-400',
  ready: 'bg-green-500/20 text-green-400',
  error: 'bg-red-500/20 text-red-400',
  exporting: 'bg-blue-500/20 text-blue-400',
}

export default function ProjectsPage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.getProjects(),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteProject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] })
      toast.success('Project deleted')
    },
  })

  return (
    <div className="min-h-screen bg-canvas">
      {/* Header */}
      <header className="border-b border-panel-border bg-canvas-50/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                <Layers className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-semibold text-text-primary">3D Builder</span>
            </a>
            <span className="text-panel-border">/</span>
            <span className="text-text-secondary text-sm">My Projects</span>
          </div>
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-200 text-white text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-xl skeleton" />
            ))}
          </div>
        ) : !projects?.length ? (
          <div className="text-center py-24">
            <Globe className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-text-primary mb-2">No projects yet</h2>
            <p className="text-text-secondary mb-6">
              Generate your first cinematic website from a prompt
            </p>
            <button
              onClick={() => router.push('/')}
              className="px-6 py-3 rounded-lg bg-accent text-white font-medium hover:bg-accent-200 transition-colors"
            >
              Create your first project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project, i) => (
              <ProjectCard
                key={project.id}
                project={project}
                index={i}
                onOpen={() => router.push(`/projects/${project.id}`)}
                onDelete={() => {
                  if (confirm('Delete this project?')) {
                    deleteMutation.mutate(project.id)
                  }
                }}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function ProjectCard({
  project,
  index,
  onOpen,
  onDelete,
}: {
  project: ProjectResponse
  index: number
  onOpen: () => void
  onDelete: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="glass rounded-xl overflow-hidden hover:border-accent/30 transition-all group cursor-pointer"
      onClick={onOpen}
    >
      {/* Thumbnail */}
      <div className="h-40 bg-canvas-200 relative overflow-hidden">
        {project.thumbnailUrl ? (
          <img src={project.thumbnailUrl} alt={project.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <Globe className="w-6 h-6 text-accent/60" />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-canvas-200 to-transparent opacity-60" />

        {/* Status badge */}
        <div className="absolute top-3 left-3">
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[project.status] || STATUS_COLORS.draft}`}>
            {project.status}
          </span>
        </div>

        {/* Actions */}
        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            className="w-8 h-8 rounded-lg bg-red-500/20 hover:bg-red-500/40 flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onOpen() }}
            className="w-8 h-8 rounded-lg bg-accent/20 hover:bg-accent/40 flex items-center justify-center transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-accent" />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-text-primary mb-1 truncate">{project.name}</h3>
        <div className="flex items-center gap-2 text-text-muted text-xs">
          <Clock className="w-3 h-3" />
          {formatDistanceToNow(project.updatedAt)}
        </div>
      </div>
    </motion.div>
  )
}
