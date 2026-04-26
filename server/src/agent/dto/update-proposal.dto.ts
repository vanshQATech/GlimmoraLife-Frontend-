import { IsArray, IsDateString, IsIn, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ProposalDocDto } from './create-proposal.dto';

export const PROPOSAL_STATUSES = ['Draft', 'Sent', 'Accepted', 'Expired', 'Converted', 'Withdrawn'] as const;

class PlanPatchDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() name?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() cover?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() premium?: string;
}

export class UpdateProposalDto {
  @ApiProperty({ enum: PROPOSAL_STATUSES, required: false })
  @IsOptional() @IsIn(PROPOSAL_STATUSES as readonly string[])
  status?: typeof PROPOSAL_STATUSES[number];

  @ApiProperty({ required: false })
  @IsOptional() @ValidateNested() @Type(() => PlanPatchDto)
  plan?: PlanPatchDto;

  @ApiProperty({ required: false }) @IsOptional() @IsDateString() validUntil?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString()     notes?: string;

  @ApiProperty({ type: [ProposalDocDto], required: false })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProposalDocDto)
  documents?: ProposalDocDto[];
}
