import { z } from 'zod'

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  prompt: z.string().min(10).max(2000),
  brandColors: z.array(z.string()).optional(),
  logoUrl: z.string().url().optional(),
})

export const RefineProjectSchema = z.object({
  instruction: z.string().min(1).max(1000),
  context: z.string().optional(),
})

export const ExportProjectSchema = z.object({
  type: z.enum(['static', 'nextjs', 'zip', 'component']).default('nextjs'),
  includeAssets: z.boolean().default(true),
})

export const ReplaceAssetSchema = z.object({
  sectionId: z.string(),
  assetRole: z.string(),
  newPrompt: z.string().min(5).max(500),
})

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>
export type RefineProjectInput = z.infer<typeof RefineProjectSchema>
export type ExportProjectInput = z.infer<typeof ExportProjectSchema>
export type ReplaceAssetInput = z.infer<typeof ReplaceAssetSchema>
