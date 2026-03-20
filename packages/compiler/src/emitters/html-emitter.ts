import type { WebsiteSpec } from '@3d-builder/schemas'
import { compileSectionToHTML } from '../templates/section-templates'
import { normalizeDesignTokens } from '../normalizers/design-normalizer'
import { emitGlobalCSS } from './css-emitter'
import { emitRuntimeJS } from './js-emitter'

export interface EmitOptions {
  assetUrls?: Record<string, string>
  inlineAssets?: boolean
  minify?: boolean
}

export function emitStaticHTML(spec: WebsiteSpec, options: EmitOptions = {}): string {
  const { assetUrls = {}, minify = false } = options
  const { site } = spec

  const tokens = normalizeDesignTokens(site.theme as any)
  const css = emitGlobalCSS(tokens)
  const js = emitRuntimeJS()

  const fontLinks = tokens.fontImports
    .map((url) => `<link rel="preload" href="${url}" as="style" onload="this.onload=null;this.rel='stylesheet'">`)
    .join('\n  ')

  const navLinks = site.sections
    .filter((s) => s.type !== 'hero')
    .slice(0, 5)
    .map((s) => `<li><a href="#${s.id}" class="nav-link">${capitalize(s.type)}</a></li>`)
    .join('\n        ')

  const sectionsHTML = site.sections
    .sort((a, b) => a.order - b.order)
    .map((section) => compileSectionToHTML(section as any, assetUrls))
    .join('\n')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${site.meta.title}</title>
  <meta name="description" content="${site.meta.description}" />
  <meta name="keywords" content="${site.meta.keywords.join(', ')}" />
  <meta property="og:title" content="${site.meta.title}" />
  <meta property="og:description" content="${site.meta.description}" />
  ${site.meta.ogImage ? `<meta property="og:image" content="${site.meta.ogImage}" />` : ''}
  ${fontLinks}
  <style>
${css}
  </style>
</head>
<body>
  <!-- Navigation -->
  <nav class="site-nav">
    <a href="#" class="nav-logo">${site.name}</a>
    <ul class="nav-links">
      ${navLinks}
    </ul>
  </nav>

  <!-- Sections -->
${sectionsHTML}

  <!-- Footer -->
  <footer class="site-footer">
    <div class="container">
      <p>&copy; ${new Date().getFullYear()} ${site.name}. Built with 3D Builder.</p>
    </div>
  </footer>

  <!-- Runtime -->
  <script>
${js}
  </script>
</body>
</html>`

  return minify ? html.replace(/\n\s*\n/g, '\n').trim() : html
}

export function emitNextJSPage(spec: WebsiteSpec, options: EmitOptions = {}): Record<string, string> {
  const { assetUrls = {} } = options
  const { site } = spec
  const tokens = normalizeDesignTokens(site.theme as any)
  const css = emitGlobalCSS(tokens)
  const js = emitRuntimeJS()

  const files: Record<string, string> = {}

  // package.json
  files['package.json'] = JSON.stringify(
    {
      name: site.name.toLowerCase().replace(/\s+/g, '-'),
      version: '1.0.0',
      scripts: {
        dev: 'next dev',
        build: 'next build',
        start: 'next start',
      },
      dependencies: {
        next: '^14.0.0',
        react: '^18.0.0',
        'react-dom': '^18.0.0',
      },
      devDependencies: {
        typescript: '^5.0.0',
        '@types/react': '^18.0.0',
        '@types/node': '^20.0.0',
      },
    },
    null,
    2
  )

  // tsconfig.json
  files['tsconfig.json'] = JSON.stringify(
    {
      compilerOptions: {
        target: 'es5',
        lib: ['dom', 'dom.iterable', 'esnext'],
        allowJs: true,
        skipLibCheck: true,
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        module: 'esnext',
        moduleResolution: 'bundler',
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: 'preserve',
        incremental: true,
        plugins: [{ name: 'next' }],
        paths: { '@/*': ['./src/*'] },
      },
      include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
      exclude: ['node_modules'],
    },
    null,
    2
  )

  // next.config.js
  files['next.config.js'] = `/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
}

module.exports = nextConfig
`

  // globals.css
  files['src/app/globals.css'] = css

  // layout.tsx
  files['src/app/layout.tsx'] = `import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '${site.meta.title}',
  description: '${site.meta.description}',
  keywords: '${site.meta.keywords.join(', ')}',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
`

  // Compile section components
  const sectionComponents = site.sections
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      const componentName = `${capitalize(section.type)}Section`
      files[`src/components/${componentName}.tsx`] = generateSectionComponent(section as any, assetUrls)
      return componentName
    })

  const importStatements = sectionComponents
    .map((name) => `import ${name} from '@/components/${name}'`)
    .join('\n')

  const sectionJSX = sectionComponents.map((name) => `      <${name} />`).join('\n')

  // page.tsx
  files['src/app/page.tsx'] = `'use client'

${importStatements}
import { useEffect } from 'react'

export default function Home() {
  useEffect(() => {
    // Runtime initialization
    ${js.replace(/`/g, '\\`').substring(0, 200)}...
  }, [])

  return (
    <main>
      <nav className="site-nav">
        <a href="#" className="nav-logo">${site.name}</a>
      </nav>
${sectionJSX}
      <footer className="site-footer">
        <div className="container">
          <p>&copy; ${new Date().getFullYear()} ${site.name}. Built with 3D Builder.</p>
        </div>
      </footer>
    </main>
  )
}
`

  // .gitignore
  files['.gitignore'] = `node_modules
.next
.env
.env.local
dist
`

  // README.md
  files['README.md'] = `# ${site.name}

> ${site.meta.description}

## Getting Started

\`\`\`bash
npm install
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) to see the result.

## Built With

- [Next.js 14](https://nextjs.org/)
- [React 18](https://reactjs.org/)
- Generated by [3D Builder](https://3d-builder.app)

*Generated on ${new Date().toLocaleDateString()}*
`

  return files
}

function generateSectionComponent(
  section: { id: string; type: string; headline?: string; subheadline?: string; body?: string; cta?: Array<{ label: string; href: string; style: string }>; assets?: Array<{ id: string; role: string; placeholder?: string }>; renderMode: string; animation?: { frameCount?: number; cameraMotion?: string } },
  assetUrls: Record<string, string>
): string {
  const bgAsset = section.assets?.find((a: { role: string }) => a.role === 'background' || a.role === 'hero')
  const bgUrl = bgAsset ? (assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''

  const ctaJSX = (section.cta || [])
    .map((cta: { label: string; href: string; style: string }) => `<a href="${cta.href}" className="btn-${cta.style}">${cta.label}</a>`)
    .join('\n        ')

  if (section.type === 'hero') {
    return `export default function ${capitalize(section.type)}Section() {
  return (
    <section id="${section.id}" className="hero-section hero-static"
      style={{ backgroundImage: '${bgUrl ? `url('${bgUrl}')` : 'none'}' }}>
      <div className="hero-overlay" />
      <div className="hero-content">
        ${section.headline ? `<h1 className="hero-headline">${section.headline}</h1>` : ''}
        ${section.subheadline ? `<p className="hero-subheadline">${section.subheadline}</p>` : ''}
        <div className="hero-cta">
          ${ctaJSX}
        </div>
      </div>
    </section>
  )
}
`
  }

  return `export default function ${capitalize(section.type)}Section() {
  return (
    <section id="${section.id}" className="section">
      <div className="container">
        ${section.headline ? `<h2 className="section-headline">${section.headline}</h2>` : ''}
        ${section.subheadline ? `<p className="section-subheadline">${section.subheadline}</p>` : ''}
        ${section.body ? `<p className="section-body">${section.body}</p>` : ''}
      </div>
    </section>
  )
}
`
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}
