import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // App UI colors
        canvas: {
          DEFAULT: '#070C1A',
          '50': '#0D1428',
          '100': '#111B33',
          '200': '#1A2540',
          '300': '#1F2E52',
        },
        panel: {
          DEFAULT: '#0D1428',
          border: '#1A2540',
          hover: '#131D35',
        },
        accent: {
          DEFAULT: '#6C63FF',
          '50': '#8B84FF',
          '100': '#6C63FF',
          '200': '#4D43FF',
          glow: 'rgba(108,99,255,0.3)',
        },
        text: {
          primary: '#F0F4FF',
          secondary: '#8896B3',
          muted: '#4A5568',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'gradient-x': 'gradient-x 8s ease infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'slide-up': 'slide-up 0.3s ease',
        'fade-in': 'fade-in 0.2s ease',
        shimmer: 'shimmer 2s linear infinite',
      },
      keyframes: {
        'gradient-x': {
          '0%, 100%': { 'background-position': '0% 50%' },
          '50%': { 'background-position': '100% 50%' },
        },
        'pulse-glow': {
          '0%, 100%': { 'box-shadow': '0 0 20px rgba(108,99,255,0.3)' },
          '50%': { 'box-shadow': '0 0 40px rgba(108,99,255,0.6)' },
        },
        'slide-up': {
          from: { transform: 'translateY(10px)', opacity: '0' },
          to: { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        shimmer: {
          '0%': { 'background-position': '-200% 0' },
          '100%': { 'background-position': '200% 0' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}

export default config
