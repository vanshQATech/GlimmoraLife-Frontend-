import {
  IsArray, IsBoolean, IsEmail, IsInt, IsOptional, IsString, ValidateNested, IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class CustomerDto {
  @IsString() name!: string;
  @IsInt() age!: number;
  @IsEmail() email!: string;
  @IsString() phone!: string;
  @IsString() occupation!: string;
}

class MedicalDto {
  @IsString() height!: string;
  @IsString() weight!: string;
  @IsBoolean() smoker!: boolean;
  @IsString() preExisting!: string;
}

class ProfessionalDto {
  @IsString() occupation!: string;
  @IsString() annualIncome!: string;
}

class NomineeDto {
  @IsString() name!: string;
  @IsString() relationship!: string;
  @IsString() age!: string;
  @IsString() phone!: string;
  @IsOptional() @IsString() address?: string;
}

class PlanDto {
  @IsString() name!: string;
  @IsString() cover!: string;
  @IsString() premium!: string;
}

export class UploadedDocDto {
  @IsString() name!: string;
  @IsNumber() size!: number;
  @IsString() dataUrl!: string;
  @IsOptional() @IsNumber() uploadedAt?: number;
  @IsOptional() @IsString() docType?: string;
  @IsOptional() @IsBoolean() verified?: boolean;
  @IsOptional() @IsString() verificationNote?: string;
}

export class CreateApplicationDto {
  @ApiProperty()
  @ValidateNested() @Type(() => CustomerDto)
  customer!: CustomerDto;

  @ApiProperty()
  @ValidateNested() @Type(() => MedicalDto)
  medical!: MedicalDto;

  @ApiProperty({ required: false })
  @IsOptional() @ValidateNested() @Type(() => ProfessionalDto)
  professional?: ProfessionalDto;

  @ApiProperty({ required: false })
  @IsOptional() @ValidateNested() @Type(() => NomineeDto)
  nominee?: NomineeDto;

  @ApiProperty()
  @ValidateNested() @Type(() => PlanDto)
  plan!: PlanDto;

  @ApiProperty({ type: [UploadedDocDto] })
  @IsArray() @ValidateNested({ each: true }) @Type(() => UploadedDocDto)
  documents!: UploadedDocDto[];
}
