import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePermissionDto, UpdatePermissionScopeDto } from './dto/permission.dto';

@Injectable()
export class AdminRolesService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll() {
    const rows = await this.prisma.rolePermission.findMany({
      orderBy: [{ role: 'asc' }, { resource: 'asc' }, { action: 'asc' }],
    });
    return rows.map(this.serialize);
  }

  async listForRole(role: Role) {
    const rows = await this.prisma.rolePermission.findMany({
      where: { role },
      orderBy: [{ resource: 'asc' }, { action: 'asc' }],
    });
    return rows.map(this.serialize);
  }

  async create(dto: CreatePermissionDto) {
    const existing = await this.prisma.rolePermission.findUnique({
      where: { role_resource_action: { role: dto.role, resource: dto.resource, action: dto.action } },
    });
    if (existing) throw new ConflictException('permission already exists for (role, resource, action)');
    const created = await this.prisma.rolePermission.create({
      data: { role: dto.role, resource: dto.resource, action: dto.action, scope: dto.scope ?? null },
    });
    return this.serialize(created);
  }

  async updateScope(id: string, dto: UpdatePermissionScopeDto) {
    const existing = await this.prisma.rolePermission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('permission not found');
    const updated = await this.prisma.rolePermission.update({
      where: { id },
      data: { scope: dto.scope ?? null },
    });
    return this.serialize(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.rolePermission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('permission not found');
    await this.prisma.rolePermission.delete({ where: { id } });
    return { ok: true as const };
  }

  private serialize = (p: any) => ({
    id: p.id,
    role: p.role,
    resource: p.resource,
    action: p.action,
    scope: p.scope ?? undefined,
    createdAt: p.createdAt.getTime(),
  });
}
