import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import type { WebsiteSpec } from '@3d-builder/schemas'

interface AssetGenerationJob {
  projectId: string
  versionId: string
  sectionId: string
  assetRole: string
  prompt: string
  provider: string
}

@Injectable()
export class AssetOrchestratorService {
  private readonly logger = new Logger(AssetOrchestratorService.name)

  constructor(
    private config: ConfigService,
    private prisma: PrismaService
  ) {}

  async planAssets(projectId: string, versionId: string, spec: WebsiteSpec): Promise<AssetGenerationJob[]> {
    const jobs: AssetGenerationJob[] = []

    for (const section of spec.site.sections) {
      if (!section.assets) continue

      for (const asset of section.assets) {
        if (asset.placeholder?.startsWith('[PENDING:')) {
          const prompt = asset.placeholder.replace('[PENDING: ', '').replace(']', '')
          jobs.push({
            projectId,
            versionId,
            sectionId: section.id,
            assetRole: asset.role,
            prompt,
            provider: 'stability',
          })
        } else if (!asset.placeholder || asset.placeholder.startsWith('http')) {
          // Already has a URL or no placeholder needed
          continue
        } else {
          // Generate based on section context
          const imagePrompt = this.buildImagePrompt(section, asset.role, spec)
          jobs.push({
            projectId,
            versionId,
            sectionId: section.id,
            assetRole: asset.role,
            prompt: imagePrompt,
            provider: this.chooseProvider(asset.role),
          })
        }
      }
    }

    return jobs
  }

  async generateAsset(job: AssetGenerationJob): Promise<string | null> {
    this.logger.log(`Generating asset: ${job.assetRole} for section ${job.sectionId}`)

    // Check for API keys
    const stabilityKey = this.config.get('STABILITY_API_KEY')
    const dalleKey = this.config.get('OPENAI_API_KEY')
    const replicateKey = this.config.get('REPLICATE_API_TOKEN')

    if (job.provider === 'stability' && stabilityKey) {
      return this.generateWithStability(job.prompt, stabilityKey)
    }

    if (job.provider === 'dalle' && dalleKey) {
      return this.generateWithDalle(job.prompt, dalleKey)
    }

    // Fallback: use a placeholder image service
    this.logger.warn(`No API key for ${job.provider}, using placeholder`)
    return this.getPlaceholderUrl(job.prompt)
  }

  private async generateWithStability(prompt: string, apiKey: string): Promise<string | null> {
    try {
      const response = await fetch(
        'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            text_prompts: [
              { text: prompt, weight: 1 },
              { text: 'blurry, low quality, watermark, text, logo', weight: -1 },
            ],
            cfg_scale: 7,
            width: 1920,
            height: 1080,
            steps: 30,
            samples: 1,
          }),
        }
      )

      if (!response.ok) {
        this.logger.error(`Stability API error: ${response.status}`)
        return null
      }

      const data = (await response.json()) as { artifacts: Array<{ base64: string }> }
      if (data.artifacts?.[0]?.base64) {
        // In production: upload to S3 and return URL
        // For now: return data URL
        return `data:image/png;base64,${data.artifacts[0].base64}`
      }
      return null
    } catch (err) {
      this.logger.error('Stability API failed', err)
      return null
    }
  }

  private async generateWithDalle(prompt: string, apiKey: string): Promise<string | null> {
    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'dall-e-3',
          prompt: prompt,
          n: 1,
          size: '1792x1024',
          quality: 'hd',
        }),
      })

      if (!response.ok) return null

      const data = (await response.json()) as { data: Array<{ url: string }> }
      return data.data?.[0]?.url || null
    } catch {
      return null
    }
  }

  private getPlaceholderUrl(prompt: string): string {
    const seed = Math.abs(prompt.split('').reduce((a, c) => a + c.charCodeAt(0), 0))
    return `https://picsum.photos/seed/${seed}/1920/1080`
  }

  private buildImagePrompt(
    section: WebsiteSpec['site']['sections'][0],
    role: string,
    spec: WebsiteSpec
  ): string {
    const siteName = spec.site.name
    const mood = spec.site.theme.palette[0]
    const sectionHeadline = section.headline || section.type

    const prompts: Record<string, string> = {
      hero: `Cinematic ${sectionHeadline} website hero background, atmospheric, high quality, 8K, professional photography, no text`,
      background: `Abstract ${sectionHeadline} background, subtle, professional, matching dark theme, no text`,
      illustration: `Modern flat illustration for ${sectionHeadline}, clean design, professional`,
      texture: `Subtle dark texture pattern, professional web background, seamless`,
    }

    return prompts[role] || prompts.background
  }

  private chooseProvider(role: string): string {
    if (role === 'video') return 'runway'
    if (role === 'frames') return 'replicate'
    return 'stability'
  }

  async saveAsset(data: {
    projectId: string
    versionId: string
    type: string
    role: string
    provider: string
    prompt: string
    storageUrl: string
    status: string
  }) {
    return this.prisma.asset.create({ data })
  }
}
