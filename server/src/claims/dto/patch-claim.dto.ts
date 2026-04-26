import {
  IsArray, IsIn, IsNumber, IsOptional, IsString, ValidateNested, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UploadedDocDto } from '../../applications/dto/create-application.dto';

export const CLAIM_ACTIONS = [
  'addDocuments',
  'validate',
  'decide',
  'requestDocument',
  'resolveDocument',
  'addNote',
  'setStatus',
] as const;

export const CLAIM_STATUSES = [
  'Submitted', 'Under Review', 'Approved', 'Rejected', 'Need Info',
] as const;

export const CLAIM_NOTE_ROLES = [
  'ops', 'medical', 'underwriter', 'manager', 'admin', 'customer', 'agent',
] as const;

export class PatchClaimDto {
  @ApiProperty({ enum: CLAIM_ACTIONS })
  @IsIn(CLAIM_ACTIONS as readonly string[])
  action!: typeof CLAIM_ACTIONS[number];

  // ---- decide / setStatus ----
  @ApiProperty({ required: false, enum: CLAIM_STATUSES })
  @IsOptional() @IsIn(CLAIM_STATUSES as readonly string[])
  status?: typeof CLAIM_STATUSES[number];

  @ApiProperty({ required: false }) @IsOptional() @IsString() comment?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() decidedBy?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() @Min(0) amountApproved?: number;

  // ---- addDocuments ----
  @ApiProperty({ required: false, type: [UploadedDocDto] })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => UploadedDocDto)
  documents?: UploadedDocDto[];

  // ---- requestDocument ----
  @ApiProperty({ required: false }) @IsOptional() @IsString() label?: string;
  @ApiProperty({ required: false, enum: ['ops', 'medical', 'underwriter'] })
  @IsOptional() @IsIn(['ops', 'medical', 'underwriter'])
  requestedBy?: 'ops' | 'medical' | 'underwriter';
  @ApiProperty({ required: false }) @IsOptional() @IsString() requestedByName?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() reason?: string;

  // ---- resolveDocument ----
  @ApiProperty({ required: false }) @IsOptional() @IsString() reqId?: string;

  // ---- addNote ----
  @ApiProperty({ required: false, enum: CLAIM_NOTE_ROLES })
  @IsOptional() @IsIn(CLAIM_NOTE_ROLES as readonly string[])
  role?: typeof CLAIM_NOTE_ROLES[number];

  @ApiProperty({ required: false }) @IsOptional() @IsString() by?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() text?: string;

  // ---- validate ----
  @ApiProperty({ required: false }) @IsOptional() @IsString() note?: string;
}
