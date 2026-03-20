import { Controller, Get, Param } from '@nestjs/common'
import { AssetsService } from './assets.service'

@Controller('projects/:projectId/assets')
export class AssetsController {
  constructor(private assets: AssetsService) {}

  @Get()
  findAll(@Param('projectId') projectId: string) {
    return this.assets.findByProject(projectId)
  }
}
