import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../common/prisma/prisma.service';

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const VERIFIED_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class OtpService {
  constructor(private readonly prisma: PrismaService) {}

  /** Generate a 6-digit code, store its bcrypt hash, return the plaintext code. */
  async issue(email: string): Promise<string> {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await bcrypt.hash(code, 10);
    // Invalidate any prior unconsumed OTPs for this email
    await this.prisma.otpToken.updateMany({
      where: { email, consumedAt: null, verifiedAt: null },
      data: { consumedAt: new Date() },
    });
    await this.prisma.otpToken.create({
      data: {
        email,
        codeHash,
        expiresAt: new Date(Date.now() + TTL_MS),
      },
    });
    return code;
  }

  async verify(email: string, code: string): Promise<void> {
    const token = await this.prisma.otpToken.findFirst({
      where: { email, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!token) throw new BadRequestException('Invalid code');
    if (token.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Code expired, request a new one');
    }
    if (token.attempts >= MAX_ATTEMPTS) {
      throw new BadRequestException('Too many attempts, request a new code');
    }

    const ok = await bcrypt.compare(code, token.codeHash);
    if (!ok) {
      await this.prisma.otpToken.update({
        where: { id: token.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid code');
    }

    await this.prisma.otpToken.update({
      where: { id: token.id },
      data: { verifiedAt: new Date() },
    });
  }

  /** Returns true if there's a recently-verified, unconsumed token for this email. */
  async isVerified(email: string): Promise<boolean> {
    const token = await this.prisma.otpToken.findFirst({
      where: {
        email,
        verifiedAt: { not: null },
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!token || !token.verifiedAt) return false;
    return token.verifiedAt.getTime() + VERIFIED_TTL_MS > Date.now();
  }

  /** Mark the most recent verified token consumed (one-time use). */
  async consume(email: string): Promise<void> {
    const token = await this.prisma.otpToken.findFirst({
      where: { email, verifiedAt: { not: null }, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (token) {
      await this.prisma.otpToken.update({
        where: { id: token.id },
        data: { consumedAt: new Date() },
      });
    }
  }
}
