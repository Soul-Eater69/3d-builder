import { Controller, Post, Get, Param, Body, Res, HttpCode, HttpStatus } from '@nestjs/common'
import { Response } from 'express'
import { ExportService, ExportType } from './export.service'

@Controller('projects/:id')
export class ExportController {
  constructor(private exportService: ExportService) {}

  @Get('preview')
  async getPreview(@Param('id') id: string, @Res() res: Response) {
    const html = await this.exportService.getPreviewHtml(id)
    res.setHeader('Content-Type', 'text/html')
    res.send(html)
  }

  @Post('export')
  @HttpCode(HttpStatus.OK)
  async export(
    @Param('id') id: string,
    @Body() body: { type?: ExportType }
  ) {
    const result = await this.exportService.exportProject(id, body.type || 'nextjs')

    return {
      type: result.type,
      files: result.files,
      fileCount: Object.keys(result.files).length,
    }
  }

  @Post('export/download')
  async downloadZip(
    @Param('id') id: string,
    @Body() body: { type?: ExportType },
    @Res() res: Response
  ) {
    const result = await this.exportService.exportProject(id, body.type || 'static')

    // Stream files as a simple JSON bundle (in production: zip with archiver)
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="export-${id}.json"`)
    res.send(JSON.stringify(result.files, null, 2))
  }
}
