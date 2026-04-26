import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role, UserStatus } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { AdminUsersService } from './admin-users.service';
import { AdminRolesService } from './admin-roles.service';
import { AdminAuditService } from './admin-audit.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreatePermissionDto, UpdatePermissionScopeDto } from './dto/permission.dto';
import { AuditQueryDto } from './dto/audit-query.dto';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly users: AdminUsersService,
    private readonly roles: AdminRolesService,
    private readonly audit: AdminAuditService,
  ) {}

  // ============================================================
  //  Users
  // ============================================================

  @Get('users')
  @ApiQuery({ name: 'role',     required: false, enum: Role })
  @ApiQuery({ name: 'status',   required: false, enum: UserStatus })
  @ApiQuery({ name: 'q',        required: false, description: 'Search by email or full name (case-insensitive contains).' })
  @ApiQuery({ name: 'page',     required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOperation({ summary: 'List users with filters + pagination.' })
  listUsers(
    @Query('role') role?: Role,
    @Query('status') status?: UserStatus,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.users.list({
      role, status, q,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  @Get('users/:id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Get one user by id.' })
  getUser(@Param('id') id: string) {
    return this.users.getOne(id);
  }

  @Post('users')
  @Audit({ action: 'admin.users.create', resourceType: 'user' })
  @ApiOperation({ summary: 'Create a user. Bypasses OTP — admin-created accounts are pre-verified.' })
  createUser(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Patch('users/:id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.users.update', resourceType: 'user' })
  @ApiOperation({
    summary: 'Update a user (fullName / phone / role / status / profile).',
    description: 'Refuses to demote or deactivate the last active admin.',
  })
  updateUser(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(actor, id, dto);
  }

  @Delete('users/:id')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.users.delete', resourceType: 'user' })
  @ApiOperation({ summary: 'Soft-delete a user (sets status=DELETED, revokes refresh tokens). Refuses if it would remove the last admin.' })
  deleteUser(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.users.softDelete(actor, id);
  }

  @Post('users/:id/suspend')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.users.suspend', resourceType: 'user' })
  @ApiOperation({ summary: 'Suspend a user (status=SUSPENDED, revokes refresh tokens).' })
  suspendUser(@Param('id') id: string) {
    return this.users.setStatus(id, UserStatus.SUSPENDED);
  }

  @Post('users/:id/activate')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.users.activate', resourceType: 'user' })
  @ApiOperation({ summary: 'Re-activate a suspended/deleted user (status=ACTIVE).' })
  activateUser(@Param('id') id: string) {
    return this.users.setStatus(id, UserStatus.ACTIVE);
  }

  @Post('users/:id/reset-password')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.users.resetPassword', resourceType: 'user' })
  @ApiOperation({
    summary: 'Generate a temporary password for a user.',
    description: 'Returns the plaintext temp password ONCE. Share with the user securely; refresh tokens are revoked so they will need to log in again.',
  })
  resetPassword(@Param('id') id: string) {
    return this.users.resetPassword(id);
  }

  // ============================================================
  //  Roles / permissions
  // ============================================================

  @Get('permissions')
  @ApiOperation({ summary: 'Full RBAC matrix (every (role, resource, action) tuple).' })
  listPermissions() {
    return this.roles.listAll();
  }

  @Get('permissions/role/:role')
  @ApiParam({ name: 'role', enum: Role })
  @ApiOperation({ summary: 'Permissions for one role.' })
  listForRole(@Param('role') role: Role) {
    return this.roles.listForRole(role);
  }

  @Post('permissions')
  @Audit({ action: 'admin.permissions.create', resourceType: 'role_permission' })
  @ApiOperation({ summary: 'Add a permission row. Conflicts on (role, resource, action) return 409.' })
  createPermission(@Body() dto: CreatePermissionDto) {
    return this.roles.create(dto);
  }

  @Patch('permissions/:id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.permissions.updateScope', resourceType: 'role_permission' })
  @ApiOperation({ summary: 'Update the scope of a permission (own / all / assigned / null).' })
  updatePermission(@Param('id') id: string, @Body() dto: UpdatePermissionScopeDto) {
    return this.roles.updateScope(id, dto);
  }

  @Delete('permissions/:id')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'admin.permissions.delete', resourceType: 'role_permission' })
  @ApiOperation({ summary: 'Delete a permission row.' })
  deletePermission(@Param('id') id: string) {
    return this.roles.remove(id);
  }

  // ============================================================
  //  Audit logs
  // ============================================================

  @Get('audit')
  @ApiOperation({
    summary: 'Search the audit log with filters + pagination.',
    description: '`before`/`after` payloads are stripped from list rows for compactness — fetch /audit/:id for full diff.',
  })
  listAudit(@Query() q: AuditQueryDto) {
    return this.audit.list(q);
  }

  @Get('audit/stats')
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to',   required: false })
  @ApiOperation({ summary: 'Audit aggregates: total, top 10 actions, top 10 actors (default window: last 30 days).' })
  auditStats(@Query('from') from?: string, @Query('to') to?: string) {
    return this.audit.stats({ from, to });
  }

  @Get('audit/:id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Full audit entry including before/after payloads.' })
  getAudit(@Param('id') id: string) {
    return this.audit.getOne(id);
  }
}
