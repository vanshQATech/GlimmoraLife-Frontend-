import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RouteNoteDto {
  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  note?: string;
}

export class SendBackDto {
  @ApiProperty({ description: 'Reason the case is going back to the customer.' })
  @IsString()
  reason!: string;
}
