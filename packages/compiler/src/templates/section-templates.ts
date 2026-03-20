import type { SectionSpec } from '@3d-builder/schemas'

export function compileHeroSection(section: SectionSpec, assetUrls: Record<string, string>): string {
  const bgAsset = section.assets?.find((a) => a.role === 'background' || a.role === 'hero')
  const bgUrl = bgAsset ? (assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''
  const hasFrameSequence = section.renderMode === 'frame-sequence'
  const hasParallax = section.renderMode === 'parallax'
  const hasVideo = section.renderMode === 'video-background'

  const ctaHtml = (section.cta || [])
    .map(
      (cta) =>
        `<a href="${cta.href}" class="btn-${cta.style}">${cta.label}</a>`
    )
    .join('\n          ')

  if (hasFrameSequence) {
    return `
<section id="${section.id}" class="hero-section hero-frame-sequence" data-section-type="frame-sequence">
  <div class="frame-sequence-container" data-frame-count="${section.animation?.frameCount || 60}">
    <canvas id="hero-canvas" class="hero-canvas"></canvas>
  </div>
  <div class="hero-content">
    ${section.headline ? `<h1 class="hero-headline">${section.headline}</h1>` : ''}
    ${section.subheadline ? `<p class="hero-subheadline">${section.subheadline}</p>` : ''}
    ${section.body ? `<p class="hero-body">${section.body}</p>` : ''}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  if (hasParallax) {
    return `
<section id="${section.id}" class="hero-section hero-parallax" data-section-type="parallax">
  <div class="parallax-bg" data-speed="0.5" style="background-image: url('${bgUrl}')"></div>
  <div class="parallax-mid" data-speed="0.3"></div>
  <div class="hero-content">
    ${section.headline ? `<h1 class="hero-headline">${section.headline}</h1>` : ''}
    ${section.subheadline ? `<p class="hero-subheadline">${section.subheadline}</p>` : ''}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  if (hasVideo) {
    const videoAsset = section.assets?.find((a) => a.role === 'video')
    const videoUrl = videoAsset ? (assetUrls[videoAsset.id] || '') : ''
    return `
<section id="${section.id}" class="hero-section hero-video" data-section-type="video">
  <video class="hero-video-bg" autoplay muted loop playsinline>
    <source src="${videoUrl}" type="video/mp4" />
  </video>
  <div class="hero-overlay"></div>
  <div class="hero-content">
    ${section.headline ? `<h1 class="hero-headline">${section.headline}</h1>` : ''}
    ${section.subheadline ? `<p class="hero-subheadline">${section.subheadline}</p>` : ''}
    <div class="hero-cta">
      ${ctaHtml}
    </div>
  </div>
</section>`
  }

  // Static hero
  return `
<section id="${section.id}" class="hero-section hero-static" data-section-type="static"
  style="${bgUrl ? `background-image: url('${bgUrl}')` : ''}">
  <div class="hero-overlay"></div>
  <div class="hero-content">
    ${section.headline ? `<h1 class="hero-headline">${section.headline}</h1>` : ''}
    ${section.subheadline ? `<p class="hero-subheadline">${section.subheadline}</p>` : ''}
    ${section.body ? `<p class="hero-body">${section.body}</p>` : ''}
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

  const cols = section.layout?.columns || 3
  const featureCards = features
    .map(
      (f) => `
    <div class="feature-card">
      ${f.icon ? `<div class="feature-icon">${f.icon}</div>` : ''}
      <h3 class="feature-title">${f.title}</h3>
      <p class="feature-description">${f.description}</p>
    </div>`
    )
    .join('\n')

  return `
<section id="${section.id}" class="features-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${section.headline}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${section.subheadline}</p>` : ''}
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
      <blockquote class="testimonial-quote">"${t.quote}"</blockquote>
      <div class="testimonial-author">
        ${t.avatar ? `<img src="${t.avatar}" alt="${t.author}" class="testimonial-avatar" />` : ''}
        <div>
          <p class="testimonial-name">${t.author}</p>
          ${t.role ? `<p class="testimonial-role">${t.role}</p>` : ''}
        </div>
      </div>
    </div>`
    )
    .join('\n')

  return `
<section id="${section.id}" class="testimonials-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${section.headline}</h2>` : ''}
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
        <h3 class="pricing-name">${p.name}</h3>
        <div class="pricing-price">
          <span class="pricing-amount">${p.price}</span>
          ${p.period ? `<span class="pricing-period">/${p.period}</span>` : ''}
        </div>
      </div>
      <ul class="pricing-features">
        ${p.features.map((f) => `<li class="pricing-feature">✓ ${f}</li>`).join('\n        ')}
      </ul>
      <a href="#" class="btn-primary pricing-cta">${p.cta}</a>
    </div>`
    )
    .join('\n')

  return `
<section id="${section.id}" class="pricing-section section" data-section-type="static">
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${section.headline}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${section.subheadline}</p>` : ''}
    <div class="pricing-grid">
      ${planCards}
    </div>
  </div>
</section>`
}

export function compileCtaSection(section: SectionSpec, _assetUrls: Record<string, string>): string {
  const ctaHtml = (section.cta || [])
    .map((cta) => `<a href="${cta.href}" class="btn-${cta.style}">${cta.label}</a>`)
    .join('\n      ')

  return `
<section id="${section.id}" class="cta-section section" data-section-type="static">
  <div class="container cta-container">
    ${section.headline ? `<h2 class="cta-headline">${section.headline}</h2>` : ''}
    ${section.subheadline ? `<p class="cta-subheadline">${section.subheadline}</p>` : ''}
    <div class="cta-actions">
      ${ctaHtml}
    </div>
  </div>
</section>`
}

export function compileGenericSection(section: SectionSpec, assetUrls: Record<string, string>): string {
  const bgAsset = section.assets?.find((a) => a.role === 'background')
  const bgUrl = bgAsset ? (assetUrls[bgAsset.id] || bgAsset.placeholder || '') : ''

  const ctaHtml = (section.cta || [])
    .map((cta) => `<a href="${cta.href}" class="btn-${cta.style}">${cta.label}</a>`)
    .join('\n      ')

  return `
<section id="${section.id}" class="section" data-section-type="${section.renderMode}"
  ${bgUrl ? `style="background-image: url('${bgUrl}')"` : ''}>
  <div class="container">
    ${section.headline ? `<h2 class="section-headline">${section.headline}</h2>` : ''}
    ${section.subheadline ? `<p class="section-subheadline">${section.subheadline}</p>` : ''}
    ${section.body ? `<p class="section-body">${section.body}</p>` : ''}
    ${ctaHtml ? `<div class="section-cta">${ctaHtml}</div>` : ''}
  </div>
</section>`
}

export function compileSectionToHTML(section: SectionSpec, assetUrls: Record<string, string>): string {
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
}
