import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DecideReferredDto {
  @ApiProperty({ example: 'Reviewed UW notes; approve as standard rates with 12-month exclusion.' })
  @IsString() @MinLength(5) @MaxLength(2000)
  comment!: string;
}
