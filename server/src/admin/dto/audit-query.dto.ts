import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class AuditQueryDto {
  @ApiProperty({ required: false, description: 'Filter by actor user id.' })
  @IsOptional() @IsString()
  actorUserId?: string;

  @ApiProperty({ required: false, description: 'Exact action match, e.g. "underwriter.approve".' })
  @IsOptional() @IsString()
  action?: string;

  @ApiProperty({ required: false, example: 'application' })
  @IsOptional() @IsString()
  resourceType?: string;

  @ApiProperty({ required: false, example: 'APP-MED01' })
  @IsOptional() @IsString()
  resourceId?: string;

  @ApiProperty({ required: false, description: 'Inclusive lower bound (ISO timestamp).' })
  @IsOptional() @IsDateString()
  from?: string;

  @ApiProperty({ required: false, description: 'Inclusive upper bound (ISO timestamp).' })
  @IsOptional() @IsDateString()
  to?: string;

  @ApiProperty({ required: false, default: 1, minimum: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @ApiProperty({ required: false, default: 50, minimum: 1, maximum: 200 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200)
  pageSize?: number = 50;
}
