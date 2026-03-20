'use client'

import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { useEditorStore } from '@/store/editor.store'

const STAGE_LABELS: Record<string, string> = {
  intent: '🧠 Analyzing your prompt',
  spec: '📐 Designing website structure',
  version: '💾 Creating version',
  assets: '🎨 Generating visual assets',
  refinement: '✏️ Applying changes',
  saving: '💾 Saving version',
  complete: '✅ Finalizing',
}

export function GenerationOverlay() {
  const { generationProgress } = useEditorStore()

  const stage = generationProgress?.stage || 'intent'
  const progress = generationProgress?.progress || 10
  const message = generationProgress?.message || 'Starting generation...'
  const stageLabel = STAGE_LABELS[stage] || message

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backdropFilter: 'blur(8px)', background: 'rgba(7,12,26,0.8)' }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="w-full max-w-md mx-6 glass rounded-2xl p-8 text-center"
      >
        {/* Animated icon */}
        <div className="relative w-16 h-16 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full bg-accent/20 animate-ping" />
          <div className="relative w-16 h-16 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-accent animate-pulse" />
          </div>
        </div>

        <h2 className="text-xl font-bold text-text-primary mb-2">Generating Website</h2>
        <p className="text-text-secondary text-sm mb-6">{stageLabel}</p>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-canvas-200 rounded-full overflow-hidden mb-3">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-accent to-purple-400"
            initial={{ width: '0%' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
        <p className="text-text-muted text-xs">{progress}%</p>

        {/* Steps */}
        <div className="mt-6 space-y-2 text-left">
          {[
            { key: 'intent', label: 'Analyzing prompt' },
            { key: 'spec', label: 'Generating website spec' },
            { key: 'assets', label: 'Creating visual assets' },
            { key: 'complete', label: 'Building preview' },
          ].map(({ key, label }) => {
            const stages = ['intent', 'spec', 'version', 'assets', 'complete']
            const stageIdx = stages.indexOf(stage)
            const itemIdx = stages.indexOf(key)
            const isDone = itemIdx < stageIdx
            const isCurrent = itemIdx === stageIdx

            return (
              <div key={key} className="flex items-center gap-3 text-xs">
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isDone ? 'bg-green-500' : isCurrent ? 'bg-accent' : 'bg-canvas-200'
                  }`}
                >
                  {isDone ? (
                    <span className="text-white text-xs">✓</span>
                  ) : isCurrent ? (
                    <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-canvas-300" />
                  )}
                </div>
                <span
                  className={
                    isDone
                      ? 'text-green-400'
                      : isCurrent
                      ? 'text-text-primary font-medium'
                      : 'text-text-muted'
                  }
                >
                  {label}
                </span>
              </div>
            )
          })}
        </div>
      </motion.div>
    </motion.div>
  )
}
