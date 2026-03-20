import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AssetsService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string) {
    return this.prisma.asset.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async findByVersion(versionId: string) {
    return this.prisma.asset.findMany({
      where: { versionId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getAssetUrlMap(versionId: string): Promise<Record<string, string>> {
    const assets = await this.findByVersion(versionId)
    const map: Record<string, string> = {}
    for (const asset of assets) {
      if (asset.storageUrl) {
        map[asset.id] = asset.storageUrl
      }
    }
    return map
  }
}
