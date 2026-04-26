import { Type } from 'class-transformer';
import {
  IsArray, IsDateString, IsEmail, IsInt, IsOptional, IsString, ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class CustomerSnapshotDto {
  @ApiProperty() @IsString()                 name!: string;
  @ApiProperty() @IsEmail()                  email!: string;
  @ApiProperty() @IsString()                 phone!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsInt()    age?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() occupation?: string;
}

class PlanSnapshotDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty() @IsString() cover!: string;
  @ApiProperty() @IsString() premium!: string;
}

class ProposalDocDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty() @IsInt()    size!: number;
  @ApiProperty() @IsString() dataUrl!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() docType?: string;
}

export class CreateProposalDto {
  @ApiProperty({ type: CustomerSnapshotDto })
  @ValidateNested() @Type(() => CustomerSnapshotDto)
  customer!: CustomerSnapshotDto;

  @ApiProperty({ type: PlanSnapshotDto, required: false })
  @IsOptional() @ValidateNested() @Type(() => PlanSnapshotDto)
  plan?: PlanSnapshotDto;

  @ApiProperty({ required: false, description: 'ISO date when the proposal expires.' })
  @IsOptional() @IsDateString()
  validUntil?: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  notes?: string;

  @ApiProperty({ type: [ProposalDocDto], required: false })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => ProposalDocDto)
  documents?: ProposalDocDto[];
}

export { ProposalDocDto };
