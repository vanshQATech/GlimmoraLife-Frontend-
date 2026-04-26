import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class CreatePermissionDto {
  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({ example: 'application' })
  @IsString()
  resource!: string;

  @ApiProperty({ example: 'decide' })
  @IsString()
  action!: string;

  @ApiProperty({ required: false, example: 'all', description: 'own | all | assigned (or any custom scope token)' })
  @IsOptional() @IsString()
  scope?: string;
}

export class UpdatePermissionScopeDto {
  @ApiProperty({ required: false })
  @IsOptional() @IsString()
  scope?: string;
}
