import {
  Controller,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common'
import { GenerationService } from './generation.service'
import { ProjectsService } from '../projects/projects.service'
import { CreateProjectDto, RefineProjectDto, GenerateProjectDto } from './generation.dto'

// TODO: extract from JWT in production. See auth middleware.
const DEV_USER_ID = 'dev-user-01'

@Controller('projects')
export class GenerationController {
  constructor(
    private generation: GenerationService,
    private projects: ProjectsService
  ) {}

  @Post('create-and-generate')
  async createAndGenerate(@Body() body: CreateProjectDto) {
    // Create project
    const project = await this.projects.create(DEV_USER_ID, body.name || this.inferName(body.prompt))

    // Start generation
    const result = await this.generation.generateWebsite(project.id, body.prompt, {
      colors: body.brandColors,
    })

    return {
      projectId: project.id,
      versionId: result.versionId,
      status: result.status,
      spec: result.spec,
    }
  }

  @Post(':id/generate')
  @HttpCode(HttpStatus.ACCEPTED)
  async generate(@Param('id') id: string, @Body() body: GenerateProjectDto) {
    // Verify project exists
    await this.projects.findOne(id)

    const result = await this.generation.generateWebsite(id, body.prompt, {
      colors: body.brandColors,
    })

    return {
      projectId: id,
      versionId: result.versionId,
      status: result.status,
    }
  }

  @Post(':id/refine')
  async refine(@Param('id') id: string, @Body() body: RefineProjectDto) {
    // Verify project exists
    await this.projects.findOne(id)

    const result = await this.generation.refineWebsite(id, body.instruction, body.versionId)

    return {
      projectId: id,
      versionId: result.versionId,
      status: result.status,
      spec: result.spec,
    }
  }

  private inferName(prompt: string): string {
    const words = prompt.trim().split(/\s+/).slice(0, 4).join(' ')
    return words.charAt(0).toUpperCase() + words.slice(1)
  }
}
