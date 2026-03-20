'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ArrowRight, Zap, Globe, Code2, Layers } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'

const EXAMPLE_PROMPTS = [
  'A cinematic SaaS landing page for an AI code assistant with dark purple theme and orbital motion',
  'Luxury fashion brand website with editorial photography, black and gold palette, elegant serif typography',
  'Futuristic fintech app with neon blue accents, data visualization, and smooth parallax scrolling',
  'Organic wellness brand with earthy tones, soft animations, and parallax nature photography',
  'Bold startup pitch site with gradient backgrounds, feature cards, and energetic scroll effects',
]

export default function HomePage() {
  const [prompt, setPrompt] = useState('')
  const [brandColors, setBrandColors] = useState<string[]>([])
  const router = useRouter()

  const generateMutation = useMutation({
    mutationFn: (data: { prompt: string; brandColors?: string[] }) =>
      api.createProject(data.prompt, data.brandColors),
    onSuccess: (data) => {
      toast.success('Website generation started!')
      router.push(`/projects/${data.projectId}`)
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Generation failed. Please try again.')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (prompt.trim().length < 10) {
      toast.error('Please describe your website in more detail')
      return
    }
    generateMutation.mutate({ prompt: prompt.trim(), brandColors })
  }

  return (
    <main className="relative min-h-screen flex flex-col overflow-hidden bg-canvas">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-accent/10 blur-3xl animate-pulse-glow" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-purple-500/10 blur-3xl animate-pulse-glow" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/5 blur-3xl" />
        {/* Grid lines */}
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(108,99,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(108,99,255,0.03) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px'
        }} />
      </div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-8 py-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-text-primary text-lg">3D Builder</span>
        </div>
        <nav className="flex items-center gap-6">
          <a href="/projects" className="text-text-secondary hover:text-text-primary text-sm transition-colors">
            My Projects
          </a>
          <a href="#features" className="text-text-secondary hover:text-text-primary text-sm transition-colors">
            Features
          </a>
          <a
            href="https://github.com"
            className="text-sm px-4 py-2 rounded-lg border border-panel-border hover:border-accent/50 text-text-secondary hover:text-text-primary transition-all"
          >
            GitHub
          </a>
        </nav>
      </header>

      {/* Hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center pt-12 pb-20">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 text-accent text-sm font-medium mb-8"
        >
          <Sparkles className="w-4 h-4" />
          Powered by Claude AI
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-6xl md:text-7xl font-bold leading-none mb-6 tracking-tight"
        >
          <span className="text-text-primary">Generate cinematic</span>
          <br />
          <span className="gradient-text">websites from prompts</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-xl text-text-secondary max-w-2xl mb-12 leading-relaxed"
        >
          Describe your vision. AI generates a complete scroll-reactive, cinematic website with
          assets, animations, and export-ready code.
        </motion.p>

        {/* Prompt Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          onSubmit={handleSubmit}
          className="w-full max-w-3xl"
        >
          <div className="relative glass rounded-2xl p-1">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your website... e.g. 'A dark cinematic SaaS landing page for an AI startup with purple accents and smooth parallax'"
              className="w-full bg-transparent rounded-xl px-6 py-5 text-text-primary placeholder-text-muted resize-none focus:outline-none text-base leading-relaxed min-h-[120px]"
              disabled={generateMutation.isPending}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  handleSubmit(e as unknown as React.FormEvent)
                }
              }}
            />
            <div className="flex items-center justify-between px-4 pb-4">
              <span className="text-text-muted text-xs">
                {prompt.length}/2000 · Press ⌘+Enter to generate
              </span>
              <button
                type="submit"
                disabled={generateMutation.isPending || prompt.length < 10}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-accent hover:bg-accent-200 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all hover:glow-purple"
              >
                {generateMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Website
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.form>

        {/* Example prompts */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 flex flex-col items-center gap-3"
        >
          <p className="text-text-muted text-xs uppercase tracking-wider">Try an example</p>
          <div className="flex flex-wrap gap-2 justify-center max-w-3xl">
            {EXAMPLE_PROMPTS.slice(0, 3).map((example, i) => (
              <button
                key={i}
                onClick={() => setPrompt(example)}
                className="text-xs px-3 py-2 rounded-lg bg-panel hover:bg-panel-hover border border-panel-border text-text-secondary hover:text-text-primary transition-all text-left max-w-sm"
              >
                {example.slice(0, 60)}...
              </button>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Features section */}
      <section id="features" className="relative z-10 border-t border-panel-border bg-canvas-50/30">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-3xl font-bold text-text-primary text-center mb-4">
            Everything you need to ship
          </h2>
          <p className="text-text-secondary text-center mb-12 max-w-xl mx-auto">
            From prompt to deployable code in minutes. No coding required.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Sparkles,
                title: 'AI-Powered Specs',
                desc: 'Claude generates structured WebsiteSpec IR — deterministic, editable, version-controlled.',
              },
              {
                icon: Zap,
                title: 'Cinematic Rendering',
                desc: 'Frame sequences, parallax layers, WebGL sections — selected automatically per section.',
              },
              {
                icon: Globe,
                title: 'Chat Refinement',
                desc: '"Make the hero darker" — AI applies structured patches to the spec, not raw code.',
              },
              {
                icon: Code2,
                title: 'Code Export',
                desc: 'Export as static HTML, Next.js project, or ZIP. Always clean, production-ready code.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass rounded-xl p-6 hover:border-accent/30 transition-all group">
                <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                  <Icon className="w-5 h-5 text-accent" />
                </div>
                <h3 className="font-semibold text-text-primary mb-2">{title}</h3>
                <p className="text-text-secondary text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
