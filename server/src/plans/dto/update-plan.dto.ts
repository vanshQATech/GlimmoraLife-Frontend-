import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CreatePlanDto } from './create-plan.dto';

export class UpdatePlanDto extends PartialType(CreatePlanDto) {
  @ApiProperty({ required: false, description: 'Toggle plan visibility without deleting.' })
  @IsOptional() @IsBoolean()
  active?: boolean;
}
