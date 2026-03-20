import { Injectable, Logger } from '@nestjs/common'
import { ProjectsService } from '../projects/projects.service'
import { PromptIntelligenceService } from '../ai/prompt-intelligence.service'
import { WebsiteSpecGeneratorService } from '../ai/website-spec-generator.service'
import { RefinementEngineService } from '../ai/refinement-engine.service'
import { AssetOrchestratorService } from './asset-orchestrator.service'
import { EventsGateway } from '../events/events.gateway'
import { validateWebsiteSpec } from '@3d-builder/compiler'
import type { WebsiteSpec } from '@3d-builder/schemas'

export interface GenerationResult {
  projectId: string
  versionId: string
  spec: WebsiteSpec
  status: 'generating' | 'ready' | 'error'
  previewHtml?: string
}

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name)

  constructor(
    private projects: ProjectsService,
    private promptIntelligence: PromptIntelligenceService,
    private specGenerator: WebsiteSpecGeneratorService,
    private refinementEngine: RefinementEngineService,
    private assetOrchestrator: AssetOrchestratorService,
    private events: EventsGateway
  ) {}

  async generateWebsite(
    projectId: string,
    userPrompt: string,
    brandContext?: { colors?: string[]; name?: string }
  ): Promise<GenerationResult> {
    this.logger.log(`Starting generation for project ${projectId}`)

    try {
      // Step 1: Update project status
      await this.projects.updateStatus(projectId, 'generating')
      this.events.emitProgress(projectId, 'intent', 10, 'Analyzing your prompt...')

      // Step 2: Extract intent
      const intent = await this.promptIntelligence.extractIntent(userPrompt, brandContext)
      await this.projects.savePromptRevision(projectId, {
        userPrompt,
        parsedIntentJson: intent as unknown as Record<string, unknown>,
        refinementType: 'initial',
      })

      this.events.emitProgress(projectId, 'spec', 30, 'Designing your website structure...')

      // Step 3: Generate website spec
      const spec = await this.specGenerator.generate(userPrompt, intent)

      // Step 4: Validate spec
      const validation = validateWebsiteSpec(spec)
      if (!validation.valid) {
        this.logger.warn(`Spec validation warnings: ${JSON.stringify(validation.warnings)}`)
      }

      this.events.emitProgress(projectId, 'version', 50, 'Building your website...')

      // Step 5: Save version
      const version = await this.projects.createVersion(projectId, {
        websiteSpecJson: spec as unknown as Record<string, unknown>,
        generatedByPrompt: userPrompt,
      })

      this.events.emitProgress(projectId, 'assets', 70, 'Generating visual assets...')

      // Step 6: Plan and generate assets (async, non-blocking)
      this.generateAssetsAsync(projectId, version.id, spec)

      this.events.emitProgress(projectId, 'complete', 90, 'Finalizing your website...')

      // Step 7: Update project
      await this.projects.updateStatus(projectId, 'ready')

      this.events.emitProjectEvent({
        projectId,
        type: 'generation:completed',
        payload: { versionId: version.id },
      })

      return {
        projectId,
        versionId: version.id,
        spec,
        status: 'ready',
      }
    } catch (error) {
      this.logger.error(`Generation failed for project ${projectId}`, error)
      await this.projects.updateStatus(projectId, 'error')
      this.events.emitProjectEvent({
        projectId,
        type: 'generation:failed',
        payload: { error: (error as Error).message },
      })
      throw error
    }
  }

  async refineWebsite(
    projectId: string,
    instruction: string,
    currentVersionId: string
  ): Promise<GenerationResult> {
    this.logger.log(`Refining project ${projectId}: "${instruction}"`)

    // Get current spec
    const currentVersion = await this.projects.getVersion(currentVersionId)
    if (!currentVersion) throw new Error('Version not found')

    const currentSpec = currentVersion.websiteSpecJson as unknown as WebsiteSpec

    // Parse refinement into patches
    this.events.emitProgress(projectId, 'refinement', 20, 'Understanding your changes...')
    const patches = await this.refinementEngine.parseRefinement(instruction, currentSpec)

    // Apply patches
    const updatedSpec = this.refinementEngine.applyPatches(currentSpec, patches)

    // Save new version
    this.events.emitProgress(projectId, 'saving', 70, 'Saving changes...')
    const newVersion = await this.projects.createVersion(projectId, {
      websiteSpecJson: updatedSpec as unknown as Record<string, unknown>,
      generatedByPrompt: instruction,
      parentVersionId: currentVersionId,
    })

    // Save revision
    await this.projects.savePromptRevision(projectId, {
      userPrompt: instruction,
      refinementType: 'chat',
    })

    // Handle asset replacements
    const assetReplacePatch = patches.find((p) => p.op === 'replace-asset')
    if (assetReplacePatch) {
      this.generateAssetsAsync(projectId, newVersion.id, updatedSpec)
    }

    this.events.emitProjectEvent({
      projectId,
      type: 'refinement:completed',
      payload: { versionId: newVersion.id, patches },
    })

    return {
      projectId,
      versionId: newVersion.id,
      spec: updatedSpec,
      status: 'ready',
    }
  }

  private async generateAssetsAsync(projectId: string, versionId: string, spec: WebsiteSpec) {
    try {
      const jobs = await this.assetOrchestrator.planAssets(projectId, versionId, spec)
      this.logger.log(`Generating ${jobs.length} assets for version ${versionId}`)

      for (const job of jobs) {
        const url = await this.assetOrchestrator.generateAsset(job)
        if (url) {
          await this.assetOrchestrator.saveAsset({
            projectId,
            versionId,
            type: 'image',
            role: job.assetRole,
            provider: job.provider,
            prompt: job.prompt,
            storageUrl: url,
            status: 'ready',
          })

          this.events.emitProjectEvent({
            projectId,
            type: 'asset:ready',
            payload: { sectionId: job.sectionId, role: job.assetRole, url },
          })
        }
      }

      this.events.emitProjectEvent({
        projectId,
        type: 'preview:ready',
        payload: { versionId },
      })
    } catch (err) {
      this.logger.error(`Asset generation failed for ${projectId}`, err)
    }
  }
}
