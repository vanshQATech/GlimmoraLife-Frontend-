import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { Prisma, Role, User } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { OtpService } from './otp.service';
import { MailerService } from './mailer.service';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly otp: OtpService,
    private readonly mailer: MailerService,
  ) {}

  // -------- OTP flow (matches existing frontend contract) --------

  async sendOtp(email: string) {
    const code = await this.otp.issue(email);
    const result = await this.mailer.sendOtp(email, code);
    return {
      ok: true as const,
      provider: result.provider,
      previewUrl: result.previewUrl,
      message:
        result.provider === 'ethereal'
          ? 'Test email sent — open the preview URL to read the code.'
          : `Verification code sent to ${email}`,
    };
  }

  async verifyOtp(email: string, code: string) {
    await this.otp.verify(email, code);
    return { ok: true as const };
  }

  async resetPassword(email: string, password: string) {
    const verified = await this.otp.isVerified(email);
    if (!verified) {
      throw new BadRequestException('Please verify your email with the OTP first');
    }
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new BadRequestException('No account found for this email');
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(password, 10) },
    });
    await this.otp.consume(email);
    return { ok: true as const, message: 'Password has been reset' };
  }

  // -------- Real auth (NEW endpoints) --------

  async signup(input: {
    email: string;
    password: string;
    fullName: string;
    role: Role;
    phone?: string;
    profile?: Record<string, unknown>;
  }) {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictException('Account already exists for this email');

    const verified = await this.otp.isVerified(input.email);

    // Promote first-class fields out of `profile` so they live in their own
    // top-level columns and show up in publicUser() / login responses. The
    // remaining role-specific keys (license, employeeId, etc.) stay in JSON.
    // Top-level `input.phone` wins over `input.profile.phone` if both are set.
    const { phone: profilePhone, ...restProfile } = (input.profile ?? {}) as { phone?: unknown } & Record<string, unknown>;
    const rawPhone = input.phone ?? profilePhone;
    const normalizedPhone = typeof rawPhone === 'string' && rawPhone.trim() ? rawPhone.trim() : null;

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 10),
        fullName: input.fullName,
        role: input.role,
        phone: normalizedPhone,
        profile: Object.keys(restProfile).length
          ? (restProfile as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        emailVerified: verified,
      },
    });
    if (verified) await this.otp.consume(input.email);
    const tokens = await this.issueTokens(user);
    return { ok: true as const, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user: this.publicUser(user) };
  }

  async login(email: string, password: string, ctx: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const tokens = await this.issueTokens(user, ctx);
    return { ok: true as const, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user: this.publicUser(user) };
  }

  async refresh(rawRefreshToken: string, ctx: { ip?: string; userAgent?: string }) {
    if (!rawRefreshToken) throw new UnauthorizedException();
    const tokens = await this.prisma.refreshToken.findMany({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { user: true },
    });
    let match: typeof tokens[number] | null = null;
    for (const t of tokens) {
      if (await bcrypt.compare(rawRefreshToken, t.tokenHash)) {
        match = t;
        break;
      }
    }
    if (!match) throw new UnauthorizedException('Invalid refresh token');

    // Rotate: revoke old, issue new in same family.
    await this.prisma.refreshToken.update({
      where: { id: match.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokens(match.user, { ...ctx, family: match.family });
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return { ok: true as const };
    const tokens = await this.prisma.refreshToken.findMany({
      where: { revokedAt: null, expiresAt: { gt: new Date() } },
      take: 200,
    });
    for (const t of tokens) {
      if (await bcrypt.compare(rawRefreshToken, t.tokenHash)) {
        await this.prisma.refreshToken.update({
          where: { id: t.id },
          data: { revokedAt: new Date() },
        });
        break;
      }
    }
    return { ok: true as const };
  }

  // -------- helpers --------

  private async issueTokens(user: User, ctx?: { ip?: string; userAgent?: string; family?: string }): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role, fullName: user.fullName },
      {
        secret: process.env.JWT_ACCESS_SECRET,
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
      },
    );
    const rawRefresh = randomBytes(48).toString('base64url');
    const refreshHash = await bcrypt.hash(rawRefresh, 10);
    const expiresAt = new Date(Date.now() + this.parseTtlMs(process.env.JWT_REFRESH_EXPIRES_IN ?? '7d'));
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshHash,
        family: ctx?.family ?? randomUUID(),
        expiresAt,
        ip: ctx?.ip,
        userAgent: ctx?.userAgent,
      },
    });
    return { accessToken, refreshToken: rawRefresh };
  }

  publicUser(user: User) {
    // Fall back to profile.phone for users created before phone was promoted
    // to a top-level column. New users have user.phone populated and so the
    // fallback is a no-op.
    const profileObj = (user.profile && typeof user.profile === 'object' && !Array.isArray(user.profile))
      ? (user.profile as Record<string, unknown>)
      : null;
    const profilePhone = typeof profileObj?.phone === 'string' ? profileObj.phone : null;

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      phone: user.phone ?? profilePhone,
      profile: user.profile ?? null,
      emailVerified: user.emailVerified,
    };
  }

  private parseTtlMs(s: string): number {
    const m = s.match(/^(\d+)([smhd])$/);
    if (!m) return 7 * 24 * 60 * 60 * 1000;
    const n = parseInt(m[1], 10);
    const unit = m[2];
    return n * ({ s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[unit] ?? 1000);
  }
}
