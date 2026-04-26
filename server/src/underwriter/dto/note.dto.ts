import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddUwNoteDto {
  @ApiProperty({ example: 'Cross-checked income proof; matches declared annual income.' })
  @IsString()
  text!: string;

  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  by?: string;
}
