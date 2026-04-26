import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestMedicalDocDto {
  @ApiProperty({ example: 'HbA1c report (last 3 months)' })
  @IsString()
  label!: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  reason?: string;
}
