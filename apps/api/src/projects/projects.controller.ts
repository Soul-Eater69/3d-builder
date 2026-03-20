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

// In production, extract from JWT. For dev, use header or query param.
const DEV_USER_ID = 'dev-user-01'

function getUserId(): string {
  return DEV_USER_ID
}

@Controller('projects')
export class ProjectsController {
  constructor(private projects: ProjectsService) {}

  @Get()
  findAll() {
    return this.projects.findAll(getUserId())
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projects.findOne(id, getUserId())
  }

  @Post()
  create(@Body() body: { name?: string }) {
    return this.projects.create(getUserId(), body.name)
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
