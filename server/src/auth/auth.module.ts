import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { MailerService } from './mailer.service';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}), // secrets resolved per-call from env
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, MailerService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
