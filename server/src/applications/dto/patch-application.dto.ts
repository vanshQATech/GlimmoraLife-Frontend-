import { IsArray, IsEnum, IsIn, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UploadedDocDto } from './create-application.dto';

export type PatchAction =
  | 'decide'
  | 'addDocuments'
  | 'advanceStage'
  | 'requestDocument'
  | 'resolveDocument'
  | 'addNote';

export const ACTIONS: PatchAction[] = [
  'decide', 'addDocuments', 'advanceStage', 'requestDocument', 'resolveDocument', 'addNote',
];

export const STAGES = [
  'submitted', 'ops_review', 'medical_pending', 'medical_review',
  'uw_review', 'approved', 'referred', 'rejected',
] as const;

export const STATUSES = ['Pending', 'Approved', 'Rejected', 'Need Info'] as const;

export const ROLES = ['ops', 'medical', 'underwriter', 'manager', 'admin', 'customer', 'agent'] as const;

export class PatchApplicationDto {
  @ApiProperty({ enum: ACTIONS })
  @IsIn(ACTIONS)
  action!: PatchAction;

  // ---- decide ----
  @ApiProperty({ required: false, enum: STATUSES })
  @IsOptional() @IsIn(STATUSES as readonly string[])
  status?: typeof STATUSES[number];

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  comment?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  decidedBy?: string;

  // ---- addDocuments ----
  @ApiProperty({ required: false, type: [UploadedDocDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => UploadedDocDto)
  documents?: UploadedDocDto[];

  // ---- advanceStage ----
  @ApiProperty({ required: false, enum: STAGES })
  @IsOptional() @IsIn(STAGES as readonly string[])
  stage?: typeof STAGES[number];

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  by?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  note?: string;

  // ---- requestDocument ----
  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  label?: string;

  @ApiProperty({ required: false, enum: ['ops', 'medical', 'underwriter'] })
  @IsOptional() @IsIn(['ops', 'medical', 'underwriter'])
  requestedBy?: 'ops' | 'medical' | 'underwriter';

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  requestedByName?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  reason?: string;

  // ---- resolveDocument ----
  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  reqId?: string;

  // ---- addNote ----
  @ApiProperty({ required: false, enum: ROLES })
  @IsOptional() @IsIn(ROLES as readonly string[])
  role?: typeof ROLES[number];

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  text?: string;
}
