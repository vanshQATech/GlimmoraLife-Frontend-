import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'customer@glimmora.ai' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Customer@123' })
  @IsString()
  @MinLength(8)
  password!: string;
}
