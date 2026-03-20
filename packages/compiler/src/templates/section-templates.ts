import type { SectionSpec } from '@3d-builder/schemas'

// ─── HTML Escaping (XSS prevention) ────────────────────────────────────────

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function escapeUrl(str: string): string {
  try {
    // Only allow safe URL protocols
    const url = new URL(str, 'https://placeholder.local')
    if (!['http:', 'https:', 'data:'].includes(url.protocol)) return ''
    return encodeURI(str).replace(/'/g, '%27').replace(/"/g, '%22')
  } catch {
    return encodeURI(str).replace(/'/g, '%27').replace(/"/g, '%22')
  }
}

// ─── CTA Compiler ──────────────────────────────────────────────────────────

function compileCtas(ctas: NonNullable<SectionSpec['cta']>): string {
  return ctas
    .map(
      (cta) =>
        `<a href="${escapeAttr(cta.href)}" class="btn-${escapeAttr(cta.style)}">${escapeHtml(cta.label)}</a>`
    )
    .join('\n          ')
}

// ─── Section Compilers ─────────────────────────────────────────────────────

export function compileHeroSection(section: SectionSpec, assetUrls: Record<string, string>): string {
  const bgAsset = section.assets?.find((a) => a.role === 'background' || a.role === 'hero')
  const bgUrl = bgAsset ? escapeUrl(assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''
  const hasFrameSequence = section.renderMode === 'frame-sequence'
  const hasParallax = section.renderMode === 'parallax'
  const hasVideo = section.renderMode === 'video-background'

  const ctaHtml = compileCtas(section.cta || [])

  const headline = section.headline ? `<h1 class="hero-headline">${escapeHtml(section.headline)}</h1>` : ''
  const subheadline = section.subheadline ? `<p class="hero-subheadline">${escapeHtml(section.subheadline)}</p>` : ''
  const body = section.body ? `<p class="hero-body">${escapeHtml(section.body)}</p>` : ''
  const sectionId = escapeAttr(section.id)

  if (hasFrameSequence) {
    return `
<section id="${sectionId}" class="hero-section hero-frame-sequence" data-section-type="frame-sequence">
  <div class="frame-sequence-container" data-frame-count="${section.animation?.frameCount || 60}">
    <canvas id="hero-canvas" class="hero-canvas"></canvas>
  </div>
  <div class="hero-content">
    ${headline}
    ${subheadline}
    ${body}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  if (hasParallax) {
    return `
<section id="${sectionId}" class="hero-section hero-parallax" data-section-type="parallax">
  <div class="parallax-bg" data-speed="0.5" style="background-image: url('${bgUrl}')"></div>
  <div class="parallax-mid" data-speed="0.3"></div>
  <div class="hero-content">
    ${headline}
    ${subheadline}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  if (hasVideo) {
    const videoAsset = section.assets?.find((a) => a.role === 'video')
    const videoUrl = videoAsset ? escapeUrl(assetUrls[videoAsset.id] || '') : ''
    return `
<section id="${sectionId}" class="hero-section hero-video" data-section-type="video">
  <video class="hero-video-bg" autoplay muted loop playsinline>
    <source src="${videoUrl}" type="video/mp4" />
  </video>
  <div class="hero-overlay"></div>
  <div class="hero-content">
    ${headline}
    ${subheadline}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  // Static hero
  return `
<section id="${sectionId}" class="hero-section hero-static" data-section-type="static"
  style="${bgUrl ? `background-image: url('${bgUrl}')` : ''}">
  <div class="hero-overlay"></div>
  <div class="hero-content">
    ${headline}
    ${subheadline}
    ${body}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
}

export function compileFeaturesSection(section: SectionSpec, _assetUrls: Record<string, string>): string {
  const features = (section.properties?.features as Array<{ icon?: string; title: string; description: string }>) || [
    { title: section.headline || 'Feature 1', description: section.body || 'Description' },
  ]

  const cols = Math.min(Math.max(section.layout?.columns || 3, 1), 6)
  const featureCards = features
    .map(
      (f) => `
    <div class="feature-card">
      ${f.icon ? `<div class="feature-icon">${escapeHtml(f.icon)}</div>` : ''}
      <h3 class="feature-title">${escapeHtml(f.title)}</h3>
      <p class="feature-description">${escapeHtml(f.description)}</p>
    </div>`
    )
    .join('\n')

  return `
<section id="${escapeAttr(section.id)}" class="features-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${escapeHtml(section.headline)}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${escapeHtml(section.subheadline)}</p>` : ''}
    <div class="features-grid" style="--cols: ${cols}">
      ${featureCards}
    </div>
  </div>
</section>`
}

export function compileTestimonialsSection(section: SectionSpec, _assetUrls: Record<string, string>): string {
  const testimonials = (section.properties?.testimonials as Array<{
    quote: string
    author: string
    role?: string
    avatar?: string
  }>) || []

  const cards = testimonials
    .map(
      (t) => `
    <div class="testimonial-card">
      <blockquote class="testimonial-quote">"${escapeHtml(t.quote)}"</blockquote>
      <div class="testimonial-author">
        ${t.avatar ? `<img src="${escapeUrl(t.avatar)}" alt="${escapeAttr(t.author)}" class="testimonial-avatar" />` : ''}
        <div>
          <p class="testimonial-name">${escapeHtml(t.author)}</p>
          ${t.role ? `<p class="testimonial-role">${escapeHtml(t.role)}</p>` : ''}
        </div>
      </div>
    </div>`
    )
    .join('\n')

  return `
<section id="${escapeAttr(section.id)}" class="testimonials-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${escapeHtml(section.headline)}</h2>` : ''}
    <div class="testimonials-grid">
      ${cards}
    </div>
  </div>
</section>`
}

export function compilePricingSection(section: SectionSpec, _assetUrls: Record<string, string>): string {
  const plans = (section.properties?.plans as Array<{
    name: string
    price: string
    period?: string
    features: string[]
    cta: string
    highlighted?: boolean
  }>) || []

  const planCards = plans
    .map(
      (p) => `
    <div class="pricing-card ${p.highlighted ? 'pricing-card--featured' : ''}">
      <div class="pricing-header">
        <h3 class="pricing-name">${escapeHtml(p.name)}</h3>
        <div class="pricing-price">
          <span class="pricing-amount">${escapeHtml(p.price)}</span>
          ${p.period ? `<span class="pricing-period">/${escapeHtml(p.period)}</span>` : ''}
        </div>
      </div>
      <ul class="pricing-features">
        ${(p.features || []).map((f) => `<li class="pricing-feature">✓ ${escapeHtml(f)}</li>`).join('\n        ')}
      </ul>
      <a href="#" class="btn-primary pricing-cta">${escapeHtml(p.cta)}</a>
    </div>`
    )
    .join('\n')

  return `
<section id="${escapeAttr(section.id)}" class="pricing-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${escapeHtml(section.headline)}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${escapeHtml(section.subheadline)}</p>` : ''}
    <div class="pricing-grid">
      ${planCards}
    </div>
  </div>
</section>`
}

export function compileCtaSection(section: SectionSpec, _assetUrls: Record<string, string>): string {
  const ctaHtml = compileCtas(section.cta || [])

  return `
<section id="${escapeAttr(section.id)}" class="cta-section section" data-section-type="static">
  <div class="container cta-container">
    ${section.headline ? `<h2 class="cta-headline">${escapeHtml(section.headline)}</h2>` : ''}
    ${section.subheadline ? `<p class="cta-subheadline">${escapeHtml(section.subheadline)}</p>` : ''}
    <div class="cta-actions">
      ${ctaHtml}
    </div>
  </div>
</section>`
}

export function compileGenericSection(section: SectionSpec, assetUrls: Record<string, string>): string {
  const bgAsset = section.assets?.find((a) => a.role === 'background')
  const bgUrl = bgAsset ? escapeUrl(assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''

  const ctaHtml = compileCtas(section.cta || [])

  return `
<section id="${escapeAttr(section.id)}" class="section" data-section-type="${escapeAttr(section.renderMode)}"
  ${bgUrl ? `style="background-image: url('${bgUrl}')"` : ''}>
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${escapeHtml(section.headline)}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${escapeHtml(section.subheadline)}</p>` : ''}
    ${section.body ? `<p class="section-body">${escapeHtml(section.body)}</p>` : ''}
    ${ctaHtml ? `<div class="section-cta">${ctaHtml}</div>` : ''}
  </div>
</section>`
}

export function compileSectionToHTML(section: SectionSpec, assetUrls: Record<string, string>): string {
  try {
    switch (section.type) {
      case 'hero':
        return compileHeroSection(section, assetUrls)
      case 'features':
        return compileFeaturesSection(section, assetUrls)
      case 'testimonials':
        return compileTestimonialsSection(section, assetUrls)
      case 'pricing':
        return compilePricingSection(section, assetUrls)
      case 'cta':
        return compileCtaSection(section, assetUrls)
      default:
        return compileGenericSection(section, assetUrls)
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return `<!-- Section "${escapeHtml(section.id)}" failed to compile: ${escapeHtml(message)} -->`
  }
}
