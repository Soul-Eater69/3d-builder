import { Module } from '@nestjs/common'
import { GenerationController } from './generation.controller'
import { GenerationService } from './generation.service'
import { AssetOrchestratorService } from './asset-orchestrator.service'

@Module({
  controllers: [GenerationController],
  providers: [GenerationService, AssetOrchestratorService],
  exports: [GenerationService],
})
export class GenerationModule {}
