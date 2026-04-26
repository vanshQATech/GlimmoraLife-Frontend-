import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ApproveDto {
  @ApiProperty({ example: 'BMI within range, no contradictions, full docs.' })
  @IsString() @MinLength(5) @MaxLength(2000)
  comment!: string;
}

export class RejectDto {
  @ApiProperty({ example: 'High risk score with declared cardiac history; declined per UW guidelines.' })
  @IsString() @MinLength(5) @MaxLength(2000)
  comment!: string;
}

export class ReferDto {
  @ApiProperty({ example: 'Borderline risk + contradictions — referring to UW manager for senior review.' })
  @IsString() @MinLength(5) @MaxLength(2000)
  reason!: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  toManagerName?: string;
}

export class SendBackToMedicalDto {
  @ApiProperty({ example: 'Need clarification on HbA1c trend before deciding.' })
  @IsString() @MinLength(5)
  reason!: string;
}
