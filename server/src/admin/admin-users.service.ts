import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { Prisma, Role, User, UserStatus } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  // -------- list / get --------

  async list(opts: { role?: Role; status?: UserStatus; q?: string; page?: number; pageSize?: number }) {
    const page = Math.max(1, opts.page ?? 1);
    const pageSize = Math.min(200, Math.max(1, opts.pageSize ?? 50));
    const where: Prisma.UserWhereInput = {
      ...(opts.role ? { role: opts.role } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.q
        ? {
            OR: [
              { email: { contains: opts.q, mode: 'insensitive' } },
              { fullName: { contains: opts.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return {
      total, page, pageSize, pages: Math.ceil(total / pageSize),
      rows: rows.map(this.serialize),
    };
  }

  async getOne(id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('user not found');
    return this.serialize(u);
  }

  // -------- create / update / delete --------

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('email already in use');
    const u = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, 10),
        fullName: dto.fullName,
        phone: dto.phone,
        role: dto.role,
        profile: (dto.profile ?? undefined) as unknown as Prisma.InputJsonValue | undefined,
        emailVerified: true, // admin-created accounts skip OTP
      },
    });
    return this.serialize(u);
  }

  async update(actor: AuthUser | undefined, id: string, dto: UpdateUserDto) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('user not found');

    // Self-protection: prevent the only admin from demoting / suspending / deleting themselves
    if (actor?.id === id || (actor?.email && u.email === actor.email)) {
      if (dto.role && dto.role !== u.role && u.role === 'admin') {
        const adminCount = await this.prisma.user.count({ where: { role: 'admin', status: 'ACTIVE' } });
        if (adminCount <= 1) throw new BadRequestException('Cannot demote the last active admin');
      }
      if (dto.status && dto.status !== 'ACTIVE' && u.role === 'admin') {
        const adminCount = await this.prisma.user.count({ where: { role: 'admin', status: 'ACTIVE' } });
        if (adminCount <= 1) throw new BadRequestException('Cannot deactivate the last active admin');
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName ?? undefined,
        phone: dto.phone ?? undefined,
        role: dto.role ?? undefined,
        status: dto.status ?? undefined,
        profile: dto.profile === undefined
          ? undefined
          : (dto.profile as unknown as Prisma.InputJsonValue),
      },
    });
    return this.serialize(updated);
  }

  async softDelete(actor: AuthUser | undefined, id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('user not found');
    if (u.role === 'admin') {
      const remaining = await this.prisma.user.count({
        where: { role: 'admin', status: 'ACTIVE', NOT: { id } },
      });
      if (remaining === 0) throw new BadRequestException('Cannot delete the last active admin');
    }
    await this.prisma.user.update({
      where: { id },
      data: { status: 'DELETED' },
    });
    // Revoke all refresh tokens for the user.
    await this.prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true as const };
  }

  // -------- status helpers --------

  async setStatus(id: string, status: UserStatus) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('user not found');
    const updated = await this.prisma.user.update({ where: { id }, data: { status } });
    if (status !== 'ACTIVE') {
      await this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return this.serialize(updated);
  }

  // -------- admin password reset --------

  async resetPassword(id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('user not found');
    const tempPassword = `Glm-${randomBytes(6).toString('base64url')}`;
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(tempPassword, 10) },
    });
    // Force re-login for the user.
    await this.prisma.refreshToken.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return {
      ok: true as const,
      message: 'Temporary password generated. Share securely; the user must change it on next login.',
      tempPassword,
    };
  }

  // -------- helper --------

  private serialize = (u: User) => ({
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone ?? undefined,
    role: u.role,
    status: u.status,
    emailVerified: u.emailVerified,
    profile: u.profile ?? undefined,
    createdAt: u.createdAt.getTime(),
    updatedAt: u.updatedAt.getTime(),
  });
}
