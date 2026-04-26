import {
  IsArray, IsBoolean, IsEmail, IsIn, IsNumber, IsOptional, IsString, ValidateNested, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UploadedDocDto } from '../../applications/dto/create-application.dto';

export const CLAIM_TYPES = [
  'Health / Hospitalization',
  'Critical Illness',
  'Accident',
  'Death',
  'Other',
] as const;

class ClaimantDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty() @IsEmail()  email!: string;
  @ApiProperty() @IsString() phone!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() relationship?: string;
}

class IncidentDto {
  @ApiProperty() @IsString() date!: string;
  @ApiProperty() @IsString() place!: string;
  @ApiProperty() @IsString() description!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() time?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() hospital?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() diagnosis?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() treatmentFrom?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() treatmentTo?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() dateOfDeath?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() causeOfDeath?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() fir?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() policeStation?: string;
}

class BillItemDto {
  @ApiProperty() @IsString() description!: string;
  @ApiProperty() @IsNumber() amount!: number;
}

class BankDetailsDto {
  @ApiProperty() @IsString() accountHolderName!: string;
  @ApiProperty() @IsString() accountNumber!: string;
  @ApiProperty() @IsString() ifsc!: string;
  @ApiProperty() @IsString() bankName!: string;
}

export class CreateClaimDto {
  @ApiProperty({ example: 'POL-2026-00042' })
  @IsString()
  policyId!: string;

  @ApiProperty({ example: 'Health Shield Plus' })
  @IsString()
  policyName!: string;

  @ApiProperty({ enum: CLAIM_TYPES, example: 'Health / Hospitalization' })
  @IsIn(CLAIM_TYPES as readonly string[])
  type!: typeof CLAIM_TYPES[number];

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  otherTypeLabel?: string;

  @ApiProperty({ required: false, description: 'Optional FK to the source application (APP-XXXXX).' })
  @IsOptional() @IsString()
  applicationId?: string;

  @ApiProperty({ type: ClaimantDto })
  @ValidateNested() @Type(() => ClaimantDto)
  claimant!: ClaimantDto;

  @ApiProperty({ required: false })
  @IsOptional() @IsBoolean()
  claimantPhoneVerified?: boolean;

  @ApiProperty({ type: IncidentDto })
  @ValidateNested() @Type(() => IncidentDto)
  incident!: IncidentDto;

  @ApiProperty({ example: 125000 })
  @IsNumber() @Min(0)
  amountClaimed!: number;

  @ApiProperty({ type: [BillItemDto], required: false })
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => BillItemDto)
  billBreakdown?: BillItemDto[];

  @ApiProperty({ type: BankDetailsDto, required: false })
  @IsOptional() @ValidateNested() @Type(() => BankDetailsDto)
  bankDetails?: BankDetailsDto;

  @ApiProperty({ required: false })
  @IsOptional() @IsBoolean()
  declarationAccepted?: boolean;

  @ApiProperty({ type: [UploadedDocDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => UploadedDocDto)
  documents!: UploadedDocDto[];
}
