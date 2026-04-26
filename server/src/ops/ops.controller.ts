import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags,
} from '@nestjs/swagger';
import { CaseStage, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { OpsService } from './ops.service';
import { RouteNoteDto, SendBackDto } from './dto/route.dto';
import { RequestMissingDocDto } from './dto/missing-doc.dto';
import { UpdateSlaTargetDto } from './dto/sla-target.dto';

@ApiTags('ops')
@ApiBearerAuth()
@Roles(Role.ops, Role.admin, Role.manager)
@Controller('ops')
export class OpsController {
  constructor(private readonly ops: OpsService) {}

  // ---- queue ----

  @Get('queue')
  @ApiQuery({ name: 'view', required: false, enum: ['all', 'need_info', 'missing_docs', 'stale'] })
  @ApiOperation({ summary: 'Ops work queue — applications in submitted / ops_review with SLA + missing-doc counts.' })
  queue(@Query('view') view?: 'all' | 'need_info' | 'missing_docs' | 'stale') {
    return this.ops.queue({ view });
  }

  @Get('queue/stats')
  @ApiOperation({ summary: 'Aggregate counters for the ops queue dashboard.' })
  queueStats() {
    return this.ops.queueStats();
  }

  // ---- intake validation ----

  @Get('applications/:id/validate')
  @ApiParam({ name: 'id' })
  @ApiOperation({
    summary: 'Run intake validation on one application.',
    description: 'Returns the completeness % plus a list of issues (blockers + warnings). Cases with blockers cannot be routed to medical until resolved.',
  })
  validate(@Param('id') id: string) {
    return this.ops.validate(id);
  }

  // ---- routing actions (each is a guarded stage transition) ----

  @Post('applications/:id/pickup')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'ops.pickup', resourceType: 'application' })
  @ApiOperation({ summary: 'Move application from `submitted` → `ops_review` (ops takes ownership).' })
  pickup(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: RouteNoteDto) {
    return this.ops.pickup(user, id, body?.note);
  }

  @Post('applications/:id/route-to-medical')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'ops.routeToMedical', resourceType: 'application' })
  @ApiOperation({
    summary: 'Move application from `ops_review` → `medical_pending`.',
    description: 'Rejects with 400 if intake validation has open blockers.',
  })
  routeToMedical(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: RouteNoteDto) {
    return this.ops.routeToMedical(user, id, body?.note);
  }

  @Post('applications/:id/send-back')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'ops.sendBack', resourceType: 'application' })
  @ApiOperation({ summary: 'Send case back to the customer for corrections (`ops_review` → `submitted`).' })
  sendBack(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: SendBackDto) {
    return this.ops.sendBack(user, id, body.reason);
  }

  // ---- missing documents ----

  @Post('applications/:id/missing-docs')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'ops.requestDocument', resourceType: 'application' })
  @ApiOperation({ summary: 'Request a missing document from the customer (status flips to Need Info).' })
  requestDoc(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: RequestMissingDocDto,
  ) {
    return this.ops.requestMissingDoc(user, id, dto);
  }

  @Patch('applications/:id/missing-docs/:reqId/resolve')
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'reqId' })
  @Audit({ action: 'ops.resolveDocument', resourceType: 'application' })
  @ApiOperation({ summary: 'Mark a previously-requested document as received.' })
  resolveDoc(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('reqId') reqId: string,
  ) {
    return this.ops.resolveMissingDoc(user, id, reqId);
  }

  // ---- SLA ----

  @Get('sla')
  @ApiOperation({ summary: 'SLA status per non-terminal application — level (normal/warn/breach), elapsed hours, target.' })
  sla() {
    return this.ops.slaSnapshot();
  }

  @Get('sla/targets')
  @ApiOperation({ summary: 'List configured SLA targets per stage.' })
  targets() {
    return this.ops.listTargets();
  }

  @Patch('sla/targets/:stage')
  @ApiParam({ name: 'stage', enum: ['submitted', 'ops_review', 'medical_pending', 'medical_review', 'uw_review'] })
  @Roles(Role.admin, Role.manager)
  @Audit({ action: 'sla.updateTarget', resourceType: 'sla_target', resourceIdParam: 'stage' })
  @ApiOperation({ summary: 'Update warn/breach hours for one stage (admin/manager only).' })
  updateTarget(@Param('stage') stage: CaseStage, @Body() dto: UpdateSlaTargetDto) {
    return this.ops.updateTarget(stage, dto);
  }
}
