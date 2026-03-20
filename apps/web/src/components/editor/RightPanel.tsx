'use client'

import { useState, useRef, useEffect } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageCircle, Settings2, Send, Bot, User, Loader2, Paintbrush2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useEditorStore } from '@/store/editor.store'
import { api, type ProjectResponse } from '@/lib/api'
import { cn, generateId } from '@/lib/utils'

interface Props {
  project: ProjectResponse
}

type Tab = 'chat' | 'properties'

export function RightPanel({ project }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('chat')

  return (
    <aside className="w-72 flex flex-col border-l border-panel-border bg-canvas-50 shrink-0">
      {/* Tab bar */}
      <div className="flex border-b border-panel-border">
        {[
          { id: 'chat' as Tab, icon: MessageCircle, label: 'Chat' },
          { id: 'properties' as Tab, icon: Settings2, label: 'Properties' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors',
              activeTab === id
                ? 'text-accent border-b-2 border-accent -mb-px'
                : 'text-text-muted hover:text-text-secondary'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Panel content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeTab === 'chat' ? (
          <ChatPanel project={project} />
        ) : (
          <PropertiesPanel />
        )}
      </div>
    </aside>
  )
}

function ChatPanel({ project }: { project: ProjectResponse }) {
  const { chatMessages, chatInput, setChatInput, addChatMessage, versionId, setVersionId, setSpec } =
    useEditorStore()
  const qc = useQueryClient()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const refineMutation = useMutation({
    mutationFn: ({ instruction, vId }: { instruction: string; vId: string }) =>
      api.refine(project.id, instruction, vId),
    onSuccess: (data) => {
      if (data.versionId) setVersionId(data.versionId)
      if (data.spec) setSpec(data.spec)
      qc.invalidateQueries({ queryKey: ['project', project.id] })

      addChatMessage({
        id: generateId(),
        role: 'assistant',
        content: 'Changes applied! The website has been updated based on your instruction.',
        timestamp: Date.now(),
      })
    },
    onError: (err: Error) => {
      toast.error(err.message)
      addChatMessage({
        id: generateId(),
        role: 'assistant',
        content: `Sorry, I couldn't apply that change: ${err.message}`,
        timestamp: Date.now(),
      })
    },
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  const handleSend = () => {
    const instruction = chatInput.trim()
    if (!instruction) return
    if (!versionId) {
      toast.error('No version to refine. Generate a website first.')
      return
    }

    addChatMessage({
      id: generateId(),
      role: 'user',
      content: instruction,
      timestamp: Date.now(),
    })
    setChatInput('')

    refineMutation.mutate({ instruction, vId: versionId })
  }

  return (
    <>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {chatMessages.length === 0 && (
          <div className="text-center py-8">
            <Bot className="w-8 h-8 text-accent/40 mx-auto mb-2" />
            <p className="text-text-muted text-xs leading-relaxed">
              Ask me to modify your website. Try:
              <br />"Make the hero darker"
              <br />"Add a testimonials section"
              <br />"Change primary color to teal"
            </p>
          </div>
        )}

        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn('flex gap-2', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}
          >
            <div
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                msg.role === 'user' ? 'bg-accent' : 'bg-canvas-200'
              )}
            >
              {msg.role === 'user' ? (
                <User className="w-3 h-3 text-white" />
              ) : (
                <Bot className="w-3 h-3 text-accent" />
              )}
            </div>
            <div
              className={cn(
                'max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed',
                msg.role === 'user'
                  ? 'bg-accent text-white rounded-tr-sm'
                  : 'bg-canvas-100 text-text-secondary border border-panel-border rounded-tl-sm'
              )}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {refineMutation.isPending && (
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-canvas-200 flex items-center justify-center">
              <Bot className="w-3 h-3 text-accent" />
            </div>
            <div className="bg-canvas-100 border border-panel-border rounded-xl rounded-tl-sm px-3 py-2">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-accent/60 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-panel-border">
        <div className="flex gap-2">
          <textarea
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Describe a change..."
            className="flex-1 bg-canvas-100 border border-panel-border rounded-lg px-3 py-2 text-xs text-text-primary placeholder-text-muted resize-none focus:outline-none focus:border-accent/50 min-h-[60px]"
            disabled={refineMutation.isPending}
          />
          <button
            onClick={handleSend}
            disabled={!chatInput.trim() || refineMutation.isPending}
            className="p-2 rounded-lg bg-accent hover:bg-accent-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all self-end"
          >
            {refineMutation.isPending ? (
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            ) : (
              <Send className="w-4 h-4 text-white" />
            )}
          </button>
        </div>
      </div>
    </>
  )
}

function PropertiesPanel() {
  const { spec, selectedSectionId } = useEditorStore()
  const theme = (spec as any)?.site?.theme
  const sections = (spec as any)?.site?.sections ?? []
  const selectedSection = sections.find((s: any) => s.id === selectedSectionId)

  if (!spec) {
    return (
      <div className="flex-1 flex items-center justify-center p-4 text-center">
        <div>
          <Paintbrush2 className="w-8 h-8 text-accent/40 mx-auto mb-2" />
          <p className="text-text-muted text-xs">Generate a website to edit properties</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-4">
      {/* Theme colors */}
      <div>
        <p className="text-text-muted text-xs uppercase tracking-wider mb-2">Theme Colors</p>
        <div className="space-y-2">
          {theme && Object.entries({
            'Primary': theme.primaryColor,
            'Secondary': theme.secondaryColor,
            'Accent': theme.accentColor,
            'Background': theme.backgroundColor,
            'Text': theme.textColor,
          }).map(([name, color]) => (
            <div key={name} className="flex items-center gap-2">
              <div
                className="w-6 h-6 rounded-md border border-panel-border shrink-0"
                style={{ background: color as string }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-text-secondary text-xs">{name}</p>
                <p className="text-text-muted text-xs font-mono">{color as string}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography */}
      {theme?.typography && (
        <div>
          <p className="text-text-muted text-xs uppercase tracking-wider mb-2">Typography</p>
          <div className="glass rounded-lg p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Heading</span>
              <span className="text-text-secondary">{theme.typography.headingFont}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Body</span>
              <span className="text-text-secondary">{theme.typography.bodyFont}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-text-muted">Scale</span>
              <span className="text-text-secondary">{theme.typography.scale}</span>
            </div>
          </div>
        </div>
      )}

      {/* Selected section */}
      {selectedSection && (
        <div>
          <p className="text-text-muted text-xs uppercase tracking-wider mb-2">
            Selected: {selectedSection.type}
          </p>
          <div className="glass rounded-lg p-3 space-y-2">
            {selectedSection.headline && (
              <div>
                <p className="text-text-muted text-xs mb-1">Headline</p>
                <p className="text-text-secondary text-xs">{selectedSection.headline}</p>
              </div>
            )}
            <div>
              <p className="text-text-muted text-xs mb-1">Render Mode</p>
              <span className="px-2 py-0.5 rounded bg-accent/10 text-accent text-xs">
                {selectedSection.renderMode}
              </span>
            </div>
            {selectedSection.animation && (
              <div>
                <p className="text-text-muted text-xs mb-1">Animation</p>
                <p className="text-text-secondary text-xs">
                  {selectedSection.animation.cameraMotion} · {selectedSection.animation.scrollBehavior}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
