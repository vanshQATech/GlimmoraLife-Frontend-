import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestMissingDocDto {
  @ApiProperty({ example: 'Latest 3 months bank statement' })
  @IsString()
  label!: string;

  @ApiProperty({ required: false, example: 'Income verification' })
  @IsOptional() @IsString()
  reason?: string;
}
