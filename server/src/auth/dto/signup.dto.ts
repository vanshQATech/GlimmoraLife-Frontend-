import { IsEmail, IsEnum, IsObject, IsOptional, IsString, Matches, MinLength } from 'class-validator';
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

  @ApiProperty({
    required: false,
    example: '+919606363622',
    description: 'Top-level phone. If passed inside `profile.phone`, the backend extracts it.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[0-9\s-]{7,20}$/, { message: 'phone must be a valid phone number' })
  phone?: string;

  @ApiProperty({
    required: false,
    example: { license: 'IRDA-XXXX' },
    description: 'Role-specific extra fields (license, employeeId, etc.). `phone` here is also accepted for backward compatibility.',
  })
  @IsOptional()
  @IsObject()
  profile?: Record<string, unknown>;
}



import Fastapi