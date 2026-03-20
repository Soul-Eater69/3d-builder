import type { WebsiteSpec, SectionSpec } from '@3d-builder/schemas'
import { compileSectionToHTML } from '../templates/section-templates'
import { normalizeDesignTokens, type NormalizedDesignTokens } from '../normalizers/design-normalizer'
import { emitGlobalCSS } from './css-emitter'
import { emitRuntimeJS } from './js-emitter'

export interface EmitOptions {
  assetUrls?: Record<string, string>
  inlineAssets?: boolean
  minify?: boolean
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function escapeJsString(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/`/g, '\\`')
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function emitStaticHTML(spec: WebsiteSpec, options: EmitOptions = {}): string {
  const { assetUrls = {}, minify = false } = options
  const { site } = spec

  const tokens = normalizeDesignTokens(site.theme)
  const css = emitGlobalCSS(tokens)
  const js = emitRuntimeJS()

  const fontLinks = tokens.fontImports
    .map((url) => `<link rel="preload" href="${escapeHtml(url)}" as="style" onload="this.onload=null;this.rel='stylesheet'">`)
    .join('\n  ')

  const navLinks = site.sections
    .filter((s) => s.type !== 'hero')
    .slice(0, 5)
    .map((s) => `<li><a href="#${escapeHtml(s.id)}" class="nav-link">${escapeHtml(capitalize(s.type))}</a></li>`)
    .join('\n        ')

  const sectionsHTML = site.sections
    .sort((a, b) => a.order - b.order)
    .map((section) => compileSectionToHTML(section, assetUrls))
    .join('\n')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(site.meta.title)}</title>
  <meta name="description" content="${escapeHtml(site.meta.description)}" />
  <meta name="keywords" content="${escapeHtml(site.meta.keywords.join(', '))}" />
  <meta property="og:title" content="${escapeHtml(site.meta.title)}" />
  <meta property="og:description" content="${escapeHtml(site.meta.description)}" />
  ${site.meta.ogImage ? `<meta property="og:image" content="${escapeHtml(site.meta.ogImage)}" />` : ''}
  ${fontLinks}
  <style>
${css}
  </style>
</head>
<body>
  <!-- Navigation -->
  <nav class="site-nav" role="navigation" aria-label="Main navigation">
    <a href="#" class="nav-logo">${escapeHtml(site.name)}</a>
    <ul class="nav-links">
      ${navLinks}
    </ul>
  </nav>

  <!-- Sections -->
  <main>
${sectionsHTML}
  </main>

  <!-- Footer -->
  <footer class="site-footer">
    <div class="container">
      <p>&copy; ${new Date().getFullYear()} ${escapeHtml(site.name)}. Built with 3D Builder.</p>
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
  const tokens = normalizeDesignTokens(site.theme)
  const css = emitGlobalCSS(tokens)

  const files: Record<string, string> = {}

  // Sanitize project name for package.json
  const safeName = site.name
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'my-website'

  // package.json
  files['package.json'] = JSON.stringify(
    {
      name: safeName,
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

  // layout.tsx (server component - no string interpolation XSS risk in metadata)
  files['src/app/layout.tsx'] = `import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: ${JSON.stringify(site.meta.title)},
  description: ${JSON.stringify(site.meta.description)},
  keywords: ${JSON.stringify(site.meta.keywords.join(', '))},
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
`

  // Compile section components - use unique names to avoid collisions
  const usedNames = new Set<string>()
  const sectionComponents = site.sections
    .sort((a, b) => a.order - b.order)
    .map((section) => {
      let componentName = `${capitalize(section.type)}Section`
      // Ensure unique component names
      if (usedNames.has(componentName)) {
        componentName = `${capitalize(section.type)}Section${section.order}`
      }
      usedNames.add(componentName)
      files[`src/components/${componentName}.tsx`] = generateSectionComponent(section, componentName, assetUrls)
      return componentName
    })

  const importStatements = sectionComponents
    .map((name) => `import ${name} from '@/components/${name}'`)
    .join('\n')

  const sectionJSX = sectionComponents.map((name) => `      <${name} />`).join('\n')

  // page.tsx
  files['src/app/page.tsx'] = `${importStatements}

export default function Home() {
  return (
    <main>
      <nav className="site-nav" role="navigation" aria-label="Main navigation">
        <a href="#" className="nav-logo">${escapeJsString(site.name)}</a>
      </nav>
${sectionJSX}
      <footer className="site-footer">
        <div className="container">
          <p>&copy; ${new Date().getFullYear()} ${escapeJsString(site.name)}. Built with 3D Builder.</p>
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

Generated by [3D Builder](https://3d-builder.app) on ${new Date().toLocaleDateString()}.
`

  return files
}

function generateSectionComponent(
  section: SectionSpec,
  componentName: string,
  assetUrls: Record<string, string>
): string {
  const bgAsset = section.assets?.find((a) => a.role === 'background' || a.role === 'hero')
  const bgUrl = bgAsset ? escapeJsString(assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''

  const ctaJSX = (section.cta || [])
    .map(
      (cta) =>
        `<a href="${escapeJsString(cta.href)}" className="btn-${escapeJsString(cta.style)}">${escapeJsString(cta.label)}</a>`
    )
    .join('\n        ')

  if (section.type === 'hero') {
    return `export default function ${componentName}() {
  return (
    <section id="${escapeJsString(section.id)}" className="hero-section hero-static"
      style={{ backgroundImage: '${bgUrl ? `url(\\'${bgUrl}\\')` : 'none'}' }}>
      <div className="hero-overlay" />
      <div className="hero-content">
        ${section.headline ? `<h1 className="hero-headline">${escapeJsString(section.headline)}</h1>` : ''}
        ${section.subheadline ? `<p className="hero-subheadline">${escapeJsString(section.subheadline)}</p>` : ''}
        <div className="hero-cta">
          ${ctaJSX}
        </div>
      </div>
    </section>
  )
}
`
  }

  return `export default function ${componentName}() {
  return (
    <section id="${escapeJsString(section.id)}" className="section">
      <div className="container">
        ${section.headline ? `<h2 className="section-headline">${escapeJsString(section.headline)}</h2>` : ''}
        ${section.subheadline ? `<p className="section-subheadline">${escapeJsString(section.subheadline)}</p>` : ''}
        ${section.body ? `<p className="section-body">${escapeJsString(section.body)}</p>` : ''}
      </div>
    </section>
  )
}
`
}
