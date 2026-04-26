import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class AssignDto {
  @ApiProperty({ enum: Role, example: Role.underwriter, description: 'Which role bucket the assignee fills.' })
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({ description: 'Target user id (must have a matching role).' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ required: false, example: 'High risk — assigning to senior UW' })
  @IsOptional() @IsString()
  note?: string;
}
