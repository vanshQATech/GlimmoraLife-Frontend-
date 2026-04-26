import { IsEmail, IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'newhire@glimmora.ai' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'TempPass@12345', minLength: 8 })
  @IsString() @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  fullName!: string;

  @ApiProperty({ enum: Role, example: Role.underwriter })
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({ required: false, example: '+91 90000 00000' })
  @IsOptional() @IsString()
  phone?: string;

  @ApiProperty({ required: false, example: { employeeId: 'UW-0042', cert: 'ACII' } })
  @IsOptional() @IsObject()
  profile?: Record<string, unknown>;
}
