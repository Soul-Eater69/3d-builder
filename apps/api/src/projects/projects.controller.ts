import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common'
import { ProjectsService } from './projects.service'

// TODO: extract from JWT in production. See auth middleware.
const DEV_USER_ID = 'dev-user-01'

@Controller('projects')
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Get()
  findAll(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.projects.findAll(DEV_USER_ID, {
      limit: limit ? Math.min(parseInt(limit, 10) || 50, 100) : 50,
      offset: offset ? parseInt(offset, 10) || 0 : 0,
    })
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projects.findOne(id, DEV_USER_ID)
  }

  @Post()
  create(@Body() body: { name?: string }) {
    return this.projects.create(DEV_USER_ID, body.name)
  }

  @Get(':id/versions')
  getVersions(@Param('id') id: string) {
    return this.projects.getVersions(id)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id') id: string) {
    return this.projects.delete(id)
  }
}
