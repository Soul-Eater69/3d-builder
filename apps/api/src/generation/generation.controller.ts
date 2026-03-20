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

const DEV_USER_ID = 'dev-user-01'

@Controller('projects')
export class GenerationController {
  constructor(
    private generation: GenerationService,
    private projects: ProjectsService
  ) {}

  @Post()
  async createAndGenerate(
    @Body()
    body: {
      prompt: string
      name?: string
      brandColors?: string[]
      logoUrl?: string
    }
  ) {
    if (!body.prompt || body.prompt.length < 10) {
      throw new BadRequestException('Prompt must be at least 10 characters')
    }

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
  async generate(
    @Param('id') id: string,
    @Body()
    body: {
      prompt: string
      brandColors?: string[]
    }
  ) {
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
  async refine(
    @Param('id') id: string,
    @Body() body: { instruction: string; versionId: string }
  ) {
    if (!body.instruction || !body.versionId) {
      throw new BadRequestException('instruction and versionId are required')
    }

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
