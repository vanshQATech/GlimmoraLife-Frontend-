import { IsEmail, IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';

export class SignupDto {
  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass123' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  fullName!: string;

  @ApiProperty({ enum: Role, example: 'customer' })
  @IsEnum(Role)
  role!: Role;

  @ApiProperty({ required: false, example: { phone: '+91...', license: 'IRDA-XXXX' } })
  @IsOptional()
  @IsObject()
  profile?: Record<string, unknown>;
}
