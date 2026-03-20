import { Module, Global } from '@nestjs/common'
import { AiService } from './ai.service'
import { PromptIntelligenceService } from './prompt-intelligence.service'
import { WebsiteSpecGeneratorService } from './website-spec-generator.service'
import { RefinementEngineService } from './refinement-engine.service'

@Global()
@Module({
  providers: [AiService, PromptIntelligenceService, WebsiteSpecGeneratorService, RefinementEngineService],
  exports: [AiService, PromptIntelligenceService, WebsiteSpecGeneratorService, RefinementEngineService],
})
export class AiModule {}
