import { IsString, IsOptional, IsArray, MinLength, MaxLength, ArrayMaxSize } from 'class-validator'

export class CreateProjectDto {
  @IsString()
  @MinLength(10, { message: 'Prompt must be at least 10 characters' })
  @MaxLength(2000)
  prompt!: string

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  brandColors?: string[]

  @IsOptional()
  @IsString()
  logoUrl?: string
}

export class GenerateProjectDto {
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  prompt!: string

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(8)
  brandColors?: string[]
}

export class RefineProjectDto {
  @IsString()
  @MinLength(1, { message: 'Instruction is required' })
  @MaxLength(1000)
  instruction!: string

  @IsString()
  versionId!: string
}
