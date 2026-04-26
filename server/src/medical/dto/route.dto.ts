import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MedicalRouteDto {
  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  note?: string;
}

export class SendBackToOpsDto {
  @ApiProperty({ description: 'Why the case is going back to ops.' })
  @IsString()
  reason!: string;
}
