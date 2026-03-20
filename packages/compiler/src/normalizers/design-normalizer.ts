import type { DesignToken } from '@3d-builder/schemas'

const FONT_STACKS: Record<string, string> = {
  'modern-sans': "'Inter', 'system-ui', -apple-system, sans-serif",
  'classic-serif': "'Playfair Display', 'Georgia', serif",
  'mono': "'JetBrains Mono', 'Fira Code', monospace",
  'display': "'Clash Display', 'Syne', sans-serif",
  'elegant': "'Cormorant Garamond', 'EB Garamond', serif",
  'geometric': "'Outfit', 'DM Sans', sans-serif",
}

const FONT_IMPORTS: Record<string, string> = {
  'modern-sans': 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap',
  'classic-serif': 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&display=swap',
  'display': 'https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&display=swap',
  'elegant': 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;600&display=swap',
  'geometric': 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap',
}

export interface NormalizedDesignTokens {
  cssVars: Record<string, string>
  fontImports: string[]
  tailwindConfig: Record<string, unknown>
}

export function normalizeDesignTokens(theme: DesignToken): NormalizedDesignTokens {
  const headingStack = FONT_STACKS[theme.typography.headingFont] || FONT_STACKS['modern-sans']
  const bodyStack = FONT_STACKS[theme.typography.bodyFont] || FONT_STACKS['modern-sans']

  const fontImports = [
    FONT_IMPORTS[theme.typography.headingFont],
    FONT_IMPORTS[theme.typography.bodyFont],
  ].filter((f): f is string => !!f && !f.includes('undefined'))

  const cssVars: Record<string, string> = {
    '--color-primary': theme.primaryColor,
    '--color-secondary': theme.secondaryColor,
    '--color-accent': theme.accentColor,
    '--color-bg': theme.backgroundColor,
    '--color-text': theme.textColor,
    '--font-heading': headingStack,
    '--font-body': bodyStack,
    '--border-radius': theme.borderRadius,
    '--section-padding': theme.spacing.sectionPadding,
    '--container-max': theme.spacing.containerMaxWidth,
    '--grid-gap': theme.spacing.gridGap,
    '--shadow-sm': theme.shadows.sm,
    '--shadow-md': theme.shadows.md,
    '--shadow-lg': theme.shadows.lg,
  }

  // Add palette vars
  theme.palette.forEach((color, i) => {
    cssVars[`--palette-${i}`] = color
  })

  const tailwindConfig = {
    colors: {
      primary: theme.primaryColor,
      secondary: theme.secondaryColor,
      accent: theme.accentColor,
      background: theme.backgroundColor,
    },
    fontFamily: {
      heading: headingStack.split(',').map((f) => f.trim()),
      body: bodyStack.split(',').map((f) => f.trim()),
    },
    borderRadius: {
      custom: theme.borderRadius,
    },
  }

  return { cssVars, fontImports, tailwindConfig }
}
