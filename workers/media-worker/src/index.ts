import { Worker, type Job } from 'bullmq'
import IORedis from 'ioredis'

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379'

const connection = new IORedis(REDIS_URL, {
  maxRetriesPerRequest: null,
})

// Image generation worker
const imageWorker = new Worker(
  'image-generation',
  async (job: Job) => {
    const { prompt, provider, width, height, projectId, assetId } = job.data
    console.log(`[ImageWorker] Processing job ${job.id}: ${prompt.slice(0, 50)}...`)

    await job.updateProgress(10)

    // Route to appropriate provider
    let url: string | null = null

    if (provider === 'stability' && process.env.STABILITY_API_KEY) {
      url = await generateWithStability(prompt, width, height)
    } else if (provider === 'dalle' && process.env.OPENAI_API_KEY) {
      url = await generateWithDalle(prompt)
    } else {
      // Placeholder
      const seed = Math.abs(prompt.split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0))
      url = `https://picsum.photos/seed/${seed}/${width || 1920}/${height || 1080}`
    }

    await job.updateProgress(100)
    return { url, assetId, projectId }
  },
  { connection, concurrency: 3 }
)

async function generateWithStability(prompt: string, width = 1920, height = 1080): Promise<string | null> {
  try {
    const response = await fetch(
      'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.STABILITY_API_KEY}`,
        },
        body: JSON.stringify({
          text_prompts: [{ text: prompt, weight: 1 }],
          cfg_scale: 7,
          width: Math.min(width, 1536),
          height: Math.min(height, 1024),
          steps: 30,
          samples: 1,
        }),
      }
    )
    if (!response.ok) return null
    const data = (await response.json()) as { artifacts: Array<{ base64: string }> }
    return data.artifacts?.[0]?.base64
      ? `data:image/png;base64,${data.artifacts[0].base64}`
      : null
  } catch {
    return null
  }
}

async function generateWithDalle(prompt: string): Promise<string | null> {
  try {
    const response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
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

imageWorker.on('completed', (job) => {
  console.log(`[ImageWorker] Job ${job.id} completed`)
})

imageWorker.on('failed', (job, err) => {
  console.error(`[ImageWorker] Job ${job?.id} failed: ${err.message}`)
})

console.log('🎨 Media Worker started')
console.log(`   Redis: ${REDIS_URL}`)
console.log(`   Stability AI: ${process.env.STABILITY_API_KEY ? 'configured' : 'not configured'}`)
console.log(`   DALL-E: ${process.env.OPENAI_API_KEY ? 'configured' : 'not configured'}`)
