'use client'

import { Layers, Image as ImageIcon, History, ChevronRight, Eye, EyeOff, GripVertical } from 'lucide-react'
import { useEditorStore } from '@/store/editor.store'
import { type ProjectResponse } from '@/lib/api'
import { cn } from '@/lib/utils'

interface Props {
  project: ProjectResponse
}

type Tab = 'layers' | 'assets' | 'versions'

const TABS: { id: Tab; icon: typeof Layers; label: string }[] = [
  { id: 'layers', icon: Layers, label: 'Layers' },
  { id: 'assets', icon: ImageIcon, label: 'Assets' },
  { id: 'versions', icon: History, label: 'History' },
]

export function LeftPanel({ project }: Props) {
  const { activePanel, setActivePanel, spec, selectedSectionId, setSelectedSection } = useEditorStore()

  const sections = (spec as any)?.site?.sections ?? []

  return (
    <aside className="w-64 flex flex-col border-r border-panel-border bg-canvas-50 shrink-0">
      {/* Tab bar */}
      <div className="flex border-b border-panel-border">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActivePanel(id)}
            className={cn(
              'flex-1 flex flex-col items-center gap-1 py-2.5 text-xs transition-colors',
              activePanel === id
                ? 'text-accent border-b-2 border-accent -mb-px'
                : 'text-text-muted hover:text-text-secondary'
            )}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-y-auto">
        {activePanel === 'layers' && (
          <div className="p-3">
            <p className="text-text-muted text-xs uppercase tracking-wider mb-2 px-1">Sections</p>
            {sections.length === 0 ? (
              <div className="text-text-muted text-xs text-center py-8">
                Generate a website to see sections
              </div>
            ) : (
              <div className="space-y-1">
                {sections
                  .sort((a: any, b: any) => a.order - b.order)
                  .map((section: any) => (
                    <SectionItem
                      key={section.id}
                      section={section}
                      isSelected={selectedSectionId === section.id}
                      onSelect={() => setSelectedSection(section.id)}
                    />
                  ))}
              </div>
            )}
          </div>
        )}

        {activePanel === 'assets' && (
          <AssetPanel project={project} />
        )}

        {activePanel === 'versions' && (
          <VersionPanel project={project} />
        )}
      </div>
    </aside>
  )
}

function SectionItem({ section, isSelected, onSelect }: {
  section: any
  isSelected: boolean
  onSelect: () => void
}) {
  const SECTION_COLORS: Record<string, string> = {
    hero: 'bg-purple-500/20 text-purple-400',
    features: 'bg-blue-500/20 text-blue-400',
    testimonials: 'bg-green-500/20 text-green-400',
    pricing: 'bg-yellow-500/20 text-yellow-400',
    cta: 'bg-red-500/20 text-red-400',
    about: 'bg-teal-500/20 text-teal-400',
    contact: 'bg-orange-500/20 text-orange-400',
    faq: 'bg-indigo-500/20 text-indigo-400',
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        'flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all group',
        isSelected ? 'bg-accent/10 border border-accent/30' : 'hover:bg-panel-hover'
      )}
    >
      <GripVertical className="w-3.5 h-3.5 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className={cn('px-1.5 py-0.5 rounded text-xs font-medium', SECTION_COLORS[section.type] || 'bg-panel text-text-muted')}>
        {section.type}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-text-primary text-xs truncate">{section.headline || section.id}</p>
        <p className="text-text-muted text-xs">{section.renderMode}</p>
      </div>
      <ChevronRight className={cn('w-3.5 h-3.5 transition-all', isSelected ? 'text-accent' : 'text-text-muted opacity-0 group-hover:opacity-100')} />
    </div>
  )
}

function AssetPanel({ project }: { project: ProjectResponse }) {
  const assets = project.assets || []

  return (
    <div className="p-3">
      <p className="text-text-muted text-xs uppercase tracking-wider mb-2 px-1">Generated Assets</p>
      {assets.length === 0 ? (
        <div className="text-text-muted text-xs text-center py-8">
          Assets will appear here after generation
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {assets.map((asset) => (
            <div key={asset.id} className="aspect-square rounded-lg overflow-hidden bg-canvas-200 relative group">
              {asset.storageUrl ? (
                <img src={asset.storageUrl} alt={asset.role} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-6 h-6 text-text-muted" />
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-1 bg-canvas/80 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-xs text-text-secondary truncate">{asset.role}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function VersionPanel({ project }: { project: ProjectResponse }) {
  const versions = project.versions || []

  return (
    <div className="p-3">
      <p className="text-text-muted text-xs uppercase tracking-wider mb-2 px-1">Version History</p>
      {versions.length === 0 ? (
        <div className="text-text-muted text-xs text-center py-8">No versions yet</div>
      ) : (
        <div className="space-y-1">
          {versions.map((v, i) => (
            <div key={v.id} className={cn(
              'p-2.5 rounded-lg cursor-pointer transition-all',
              i === 0 ? 'bg-accent/10 border border-accent/20' : 'hover:bg-panel-hover'
            )}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-text-primary">v{v.versionNumber}</span>
                {i === 0 && <span className="text-xs px-1.5 py-0.5 rounded bg-accent/20 text-accent">Current</span>}
              </div>
              <p className="text-text-muted text-xs truncate">{v.generatedByPrompt}</p>
              <p className="text-text-muted text-xs mt-0.5">
                {new Date(v.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
