import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CaseStage, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { ManagerService } from './manager.service';
import { AssignDto } from './dto/assign.dto';
import { DecideReferredDto } from './dto/decide-referred.dto';

@ApiTags('manager')
@ApiBearerAuth()
@Roles(Role.manager, Role.admin)
@Controller('manager')
export class ManagerController {
  constructor(private readonly mgr: ManagerService) {}

  // ---- workload ----

  @Get('workload')
  @ApiOperation({
    summary: 'Per-user workload — active case counts grouped by user, plus unassigned cases per stage.',
  })
  workload() {
    return this.mgr.workload();
  }

  // ---- queue overview ----

  @Get('queue')
  @ApiQuery({ name: 'stage', required: false, enum: ['submitted', 'ops_review', 'medical_pending', 'medical_review', 'uw_review', 'referred'] })
  @ApiOperation({ summary: 'All non-terminal applications with active owner + SLA level + risk.' })
  queue(@Query('stage') stage?: CaseStage) {
    return this.mgr.queueOverview({ stage });
  }

  // ---- SLA bottlenecks ----

  @Get('sla/bottlenecks')
  @ApiOperation({ summary: 'Cases breaching/warning SLA, grouped by stage with sample case ids.' })
  bottlenecks() {
    return this.mgr.bottlenecks();
  }

  @Get('exceptions')
  @ApiOperation({ summary: 'Stuck cases — Need Info, Referred, or with stale (>48h) open document requests.' })
  exceptions() {
    return this.mgr.exceptions();
  }

  // ---- assignment ----

  @Get('users')
  @ApiQuery({ name: 'role', required: false, enum: Role })
  @ApiOperation({ summary: 'List operational users (ops/medical/underwriter/manager) for assignment dropdowns.' })
  users(@Query('role') role?: Role) {
    return this.mgr.listOperationalUsers(role);
  }

  @Post('applications/:id/assign')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'manager.assign', resourceType: 'application' })
  @ApiOperation({ summary: 'Assign a case to a specific user for a given role bucket.' })
  assign(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: AssignDto) {
    return this.mgr.assign(user, id, dto);
  }

  @Delete('applications/:id/assignments/:assignmentId')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'assignmentId' })
  @Audit({ action: 'manager.unassign', resourceType: 'application' })
  @ApiOperation({ summary: 'Unassign (close) one active assignment.' })
  unassign(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
  ) {
    return this.mgr.unassign(user, id, assignmentId);
  }

  @Get('applications/:id/assignments')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Full assignment history for one case (active + closed).' })
  assignments(@Param('id') id: string) {
    return this.mgr.listAssignments(id);
  }

  // ---- decide referred cases ----

  @Post('cases/:id/approve')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'manager.approveReferred', resourceType: 'application' })
  @ApiOperation({ summary: 'Approve a `referred` case (manager override).' })
  approveReferred(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: DecideReferredDto) {
    return this.mgr.approveReferred(user, id, dto);
  }

  @Post('cases/:id/reject')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'manager.rejectReferred', resourceType: 'application' })
  @ApiOperation({ summary: 'Reject a `referred` case (manager override).' })
  rejectReferred(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: DecideReferredDto) {
    return this.mgr.rejectReferred(user, id, dto);
  }
}
