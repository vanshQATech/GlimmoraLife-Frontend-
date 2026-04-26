import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestInfoDto {
  @ApiProperty({ example: 'Updated salary slip (last 3 months)' })
  @IsString()
  label!: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  reason?: string;
}
