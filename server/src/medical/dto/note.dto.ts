import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddMedicalNoteDto {
  @ApiProperty({ example: 'Reviewed HbA1c report — values within acceptable range.' })
  @IsString()
  text!: string;

  @ApiProperty({ required: false, description: 'Override the displayed reviewer name (defaults to logged-in user).' })
  @IsOptional() @IsString()
  by?: string;
}
