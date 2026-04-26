import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSlaTargetDto {
  @ApiProperty({ required: false, example: 12 })
  @IsOptional() @IsInt() @Min(1)
  warnHours?: number;

  @ApiProperty({ required: false, example: 24 })
  @IsOptional() @IsInt() @Min(1)
  breachHours?: number;

  @ApiProperty({ required: false, example: true })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
