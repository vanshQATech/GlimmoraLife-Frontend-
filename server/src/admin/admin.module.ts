import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminUsersService } from './admin-users.service';
import { AdminRolesService } from './admin-roles.service';
import { AdminAuditService } from './admin-audit.service';

@Module({
  controllers: [AdminController],
  providers: [AdminUsersService, AdminRolesService, AdminAuditService],
  exports: [AdminUsersService, AdminRolesService, AdminAuditService],
})
export class AdminModule {}
