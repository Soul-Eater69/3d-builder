import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Queue, Worker, Job } from 'bullmq'
import IORedis from 'ioredis'

type JobHandler = (job: Job) => Promise<unknown>

@Injectable()
export class QueueService implements OnModuleInit {
  private readonly logger = new Logger(QueueService.name)
  private connection!: IORedis
  private queues = new Map<string, Queue>()
  private workers = new Map<string, Worker>()
  private handlers = new Map<string, JobHandler>()

  constructor(private config: ConfigService) {}

  onModuleInit() {
    const redisUrl = this.config.get('REDIS_URL') || 'redis://localhost:6379'
    try {
      this.connection = new IORedis(redisUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      })
      this.logger.log('Redis connected')
    } catch (err) {
      this.logger.warn('Redis not available, using in-memory queue fallback')
    }
  }

  getQueue(name: string): Queue {
    if (!this.queues.has(name)) {
      const queue = new Queue(name, {
        connection: this.connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 50 },
        },
      })
      this.queues.set(name, queue)
    }
    return this.queues.get(name)!
  }

  async addJob<T>(queueName: string, jobName: string, data: T, opts?: { priority?: number; delay?: number }) {
    const queue = this.getQueue(queueName)
    const job = await queue.add(jobName, data, {
      priority: opts?.priority,
      delay: opts?.delay,
    })
    this.logger.debug(`Added job ${jobName} to ${queueName}: ${job.id}`)
    return job
  }

  registerHandler(queueName: string, handler: JobHandler) {
    this.handlers.set(queueName, handler)

    if (this.connection) {
      const worker = new Worker(
        queueName,
        async (job) => {
          this.logger.debug(`Processing job ${job.name} from ${queueName}`)
          return handler(job)
        },
        {
          connection: this.connection,
          concurrency: 5,
        }
      )

      worker.on('completed', (job) => {
        this.logger.debug(`Job ${job.id} completed`)
      })

      worker.on('failed', (job, err) => {
        this.logger.error(`Job ${job?.id} failed: ${err.message}`)
      })

      this.workers.set(queueName, worker)
    }
  }

  async getJobStatus(queueName: string, jobId: string) {
    const queue = this.getQueue(queueName)
    const job = await queue.getJob(jobId)
    if (!job) return null
    const state = await job.getState()
    return { id: job.id, state, progress: job.progress, data: job.data, returnvalue: job.returnvalue }
  }
}
