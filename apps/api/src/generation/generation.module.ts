import { Module } from '@nestjs/common'
import { GenerationController } from './generation.controller'
import { GenerationService } from './generation.service'
import { AssetOrchestratorService } from './asset-orchestrator.service'
import { ProjectsModule } from '../projects/projects.module'

@Module({
  imports: [ProjectsModule],
  controllers: [GenerationController],
  providers: [GenerationService, AssetOrchestratorService],
  exports: [GenerationService, AssetOrchestratorService],
})
export class GenerationModule {}
