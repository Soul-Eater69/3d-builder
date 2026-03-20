import { Injectable, NotFoundException, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { v4 as uuidv4 } from 'uuid'

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name)

  constructor(private prisma: PrismaService) {}

  async findAll(ownerId: string) {
    return this.prisma.project.findMany({
      where: { ownerId },
      include: { versions: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
    })
  }

  async findOne(id: string, ownerId?: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, ...(ownerId ? { ownerId } : {}) },
      include: {
        versions: { orderBy: { versionNumber: 'desc' }, take: 5 },
        promptRevisions: { orderBy: { createdAt: 'desc' }, take: 10 },
        assets: { orderBy: { createdAt: 'desc' } },
      },
    })

    if (!project) throw new NotFoundException(`Project ${id} not found`)
    return project
  }

  async create(ownerId: string, name?: string) {
    // Ensure user exists (dev mode: auto-create)
    await this.prisma.user.upsert({
      where: { id: ownerId },
      create: { id: ownerId, email: `${ownerId}@dev.local`, name: 'Developer' },
      update: {},
    })

    return this.prisma.project.create({
      data: {
        ownerId,
        name: name || 'Untitled Project',
        status: 'draft',
      },
    })
  }

  async updateStatus(id: string, status: string) {
    return this.prisma.project.update({
      where: { id },
      data: { status, updatedAt: new Date() },
    })
  }

  async updateCurrentVersion(id: string, versionId: string, thumbnailUrl?: string) {
    return this.prisma.project.update({
      where: { id },
      data: {
        currentVersionId: versionId,
        ...(thumbnailUrl ? { thumbnailUrl } : {}),
        status: 'ready',
        updatedAt: new Date(),
      },
    })
  }

  async createVersion(projectId: string, data: {
    websiteSpecJson: Record<string, unknown>
    sceneConfigJson?: Record<string, unknown>
    generatedByPrompt: string
    parentVersionId?: string
  }) {
    const lastVersion = await this.prisma.projectVersion.findFirst({
      where: { projectId },
      orderBy: { versionNumber: 'desc' },
    })

    const version = await this.prisma.projectVersion.create({
      data: {
        projectId,
        websiteSpecJson: data.websiteSpecJson,
        sceneConfigJson: data.sceneConfigJson || {},
        generatedByPrompt: data.generatedByPrompt,
        parentVersionId: data.parentVersionId || null,
        versionNumber: (lastVersion?.versionNumber || 0) + 1,
      },
    })

    await this.updateCurrentVersion(projectId, version.id)
    return version
  }

  async getVersions(projectId: string) {
    return this.prisma.projectVersion.findMany({
      where: { projectId },
      orderBy: { versionNumber: 'desc' },
    })
  }

  async getVersion(versionId: string) {
    return this.prisma.projectVersion.findUnique({ where: { id: versionId } })
  }

  async savePromptRevision(projectId: string, data: {
    userPrompt: string
    parsedIntentJson?: Record<string, unknown>
    refinementType: string
  }) {
    return this.prisma.promptRevision.create({
      data: {
        projectId,
        userPrompt: data.userPrompt,
        parsedIntentJson: data.parsedIntentJson || {},
        refinementType: data.refinementType,
      },
    })
  }

  async delete(id: string) {
    return this.prisma.project.delete({ where: { id } })
  }
}
