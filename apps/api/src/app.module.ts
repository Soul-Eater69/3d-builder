import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ProjectsModule } from './projects/projects.module'
import { GenerationModule } from './generation/generation.module'
import { AssetsModule } from './assets/assets.module'
import { ExportModule } from './export/export.module'
import { PrismaModule } from './prisma/prisma.module'
import { AiModule } from './ai/ai.module'
import { QueueModule } from './queue/queue.module'
import { EventsModule } from './events/events.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    PrismaModule,
    QueueModule,
    AiModule,
    EventsModule,
    ProjectsModule,
    GenerationModule,
    AssetsModule,
    ExportModule,
  ],
})
export class AppModule {}
