# 3D Builder

> Generate cinematic, scroll-reactive websites from a prompt. Better than Draftly.

## Architecture

This project implements a **structured intermediate representation (IR)** approach:

```
User Prompt → PromptIntent → WebsiteSpec (IR) → Deterministic Compiler → Production Code
```

AI generates the **spec**. Templates generate the **code**. This ensures:
- Deterministic, reliable output
- Version-diffable specs
- Chat refinements as structured patches
- Clean, exportable code every time

### Monorepo Structure

```
apps/
  web/          # Next.js 14 frontend (editor UI)
  api/          # NestJS backend (generation, AI, export)
packages/
  domain/       # Core entities and TypeScript types
  schemas/      # Zod schemas for WebsiteSpec IR
  compiler/     # WebsiteSpec → HTML/Next.js compiler
```

### Key Features

1. **Prompt → Spec → Code** — AI generates structured `WebsiteSpec` JSON, compiler emits code
2. **Cinematic Rendering Modes** — parallax, frame-sequence, WebGL, video-background, static
3. **Chat Refinement** — "make it darker" → structured spec patches → incremental rebuild
4. **Real-time Progress** — WebSocket events stream generation progress to the editor
5. **Code Export** — Static HTML, Next.js project, or ZIP bundle
6. **Version History** — Every refinement creates a new versioned spec

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- Docker + Docker Compose

### 1. Clone and install

```bash
git clone <repo>
cd 3d-builder
pnpm install
```

### 2. Configure environment

```bash
cp apps/api/.env.example apps/api/.env.local
# Edit apps/api/.env.local with your API keys:
# ANTHROPIC_API_KEY=sk-ant-...
# STABILITY_API_KEY=sk-...  (optional, for image generation)
# OPENAI_API_KEY=sk-...     (optional, for DALL-E)
```

### 3. Start infrastructure

```bash
docker-compose up postgres redis -d
```

### 4. Initialize database

```bash
cd apps/api
npx prisma migrate dev --name init
```

### 5. Start development servers

```bash
# From root
pnpm dev

# Or individually:
pnpm dev:api   # NestJS API on :4000
pnpm dev:web   # Next.js on :3000
```

Open http://localhost:3000

## WebsiteSpec IR Schema

The core intermediate representation:

```json
{
  "schemaVersion": "1.0",
  "site": {
    "name": "Orbit AI",
    "tagline": "Build immersive AI experiences",
    "theme": {
      "palette": ["#0B1020", "#FF7A00"],
      "primaryColor": "#FF7A00",
      "backgroundColor": "#0B1020",
      "typography": { "headingFont": "display", "bodyFont": "modern-sans" }
    },
    "sections": [
      {
        "id": "hero",
        "type": "hero",
        "renderMode": "frame-sequence",
        "headline": "Build immersive AI experiences",
        "animation": { "cameraMotion": "forward-drift", "frameCount": 90 },
        "cta": [{ "label": "Start now", "href": "#features", "style": "primary" }]
      }
    ]
  }
}
```

## API Reference

### Generation

```bash
# Create project and generate
POST /api/projects
{ "prompt": "A cinematic SaaS landing page...", "brandColors": ["#6C63FF"] }

# Refine with chat
POST /api/projects/:id/refine
{ "instruction": "Make the hero darker", "versionId": "..." }

# Export
POST /api/projects/:id/export
{ "type": "nextjs" }
```

### Preview

```bash
# Live preview (rendered HTML)
GET /api/projects/:id/preview
```

## Rendering Modes

| Mode | Description | Best For |
|------|-------------|----------|
| `static` | Normal section | Features, pricing, footer |
| `parallax` | Multi-layer depth | Hero backgrounds |
| `frame-sequence` | Video scrubbed by scroll | Cinematic hero |
| `webgl` | Real 3D with Three.js | Product showcases |
| `video-background` | Autoplay video | Brand heroes |
| `canvas-motion` | Animated canvas | Abstract animations |

## Tech Stack

- **Frontend**: Next.js 14, Tailwind CSS, Framer Motion, Zustand, React Query
- **Backend**: NestJS, Prisma, BullMQ, Socket.IO
- **AI**: Claude (Anthropic) for spec generation and refinement
- **Image Gen**: Stability AI, DALL-E 3 (optional)
- **Database**: PostgreSQL
- **Queue**: Redis + BullMQ
- **Export**: Static HTML, Next.js, ZIP

## License

MIT
