import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { MedicalService } from './medical.service';
import { AddMedicalNoteDto } from './dto/note.dto';
import { RequestMedicalDocDto } from './dto/missing-doc.dto';
import { MedicalRouteDto, SendBackToOpsDto } from './dto/route.dto';

@ApiTags('medical')
@ApiBearerAuth()
@Roles(Role.medical, Role.manager, Role.admin)
@Controller('medical')
export class MedicalController {
  constructor(private readonly medical: MedicalService) {}

  // ---- queue ----

  @Get('cases')
  @ApiQuery({ name: 'view', required: false, enum: ['all', 'high_risk', 'contradictions', 'awaiting_docs'] })
  @ApiOperation({
    summary: 'List medical cases (medical_pending + medical_review).',
    description: 'Each row includes the latest medical summary (if any), risk score, contradiction count, and open-doc-request count.',
  })
  cases(@Query('view') view?: 'all' | 'high_risk' | 'contradictions' | 'awaiting_docs') {
    return this.medical.cases({ view });
  }

  @Get('cases/stats')
  @ApiOperation({ summary: 'Counters for the medical dashboard.' })
  stats() {
    return this.medical.caseStats();
  }

  @Get('cases/:id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'One application from the medical viewpoint (full detail + latest summary inline).' })
  one(@Param('id') id: string) {
    return this.medical.getCase(id);
  }

  // ---- routing ----

  @Post('cases/:id/pickup')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.pickup', resourceType: 'application' })
  @ApiOperation({ summary: 'Move case from `medical_pending` → `medical_review`.' })
  pickup(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: MedicalRouteDto) {
    return this.medical.pickup(user, id, body?.note);
  }

  @Post('cases/:id/route-to-underwriter')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.routeToUnderwriter', resourceType: 'application' })
  @ApiOperation({
    summary: 'Move case from `medical_review` → `uw_review`.',
    description: 'Rejects with 400 if no medical summary exists yet OR if any document request is still open.',
  })
  routeToUw(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: MedicalRouteDto) {
    return this.medical.routeToUnderwriter(user, id, body?.note);
  }

  @Post('cases/:id/send-back-to-ops')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.sendBackToOps', resourceType: 'application' })
  @ApiOperation({ summary: 'Return case to ops for routing fixes (`medical_review` → `ops_review`).' })
  sendBack(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: SendBackToOpsDto) {
    return this.medical.sendBackToOps(user, id, body.reason);
  }

  // ---- notes / docs ----

  @Post('cases/:id/notes')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.addNote', resourceType: 'application' })
  @ApiOperation({ summary: 'Add a medical note (visible to ops, UW, manager).' })
  note(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: AddMedicalNoteDto) {
    return this.medical.addNote(user, id, dto);
  }

  @Post('cases/:id/missing-docs')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.requestDocument', resourceType: 'application' })
  @ApiOperation({ summary: 'Request a medical document from the customer.' })
  requestDoc(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RequestMedicalDocDto) {
    return this.medical.requestDoc(user, id, dto);
  }

  @Patch('cases/:id/missing-docs/:reqId/resolve')
  @ApiParam({ name: 'id' })
  @ApiParam({ name: 'reqId' })
  @Audit({ action: 'medical.resolveDocument', resourceType: 'application' })
  @ApiOperation({ summary: 'Mark a previously-requested medical document as received.' })
  resolveDoc(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('reqId') reqId: string) {
    return this.medical.resolveDoc(user, id, reqId);
  }

  // ---- summary ----

  @Post('cases/:id/summary')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'medical.generateSummary', resourceType: 'application' })
  @ApiOperation({
    summary: 'Generate a medical summary for the case.',
    description: 'Uses Anthropic Claude when ANTHROPIC_API_KEY is set; otherwise falls back to a deterministic heuristic. The result is appended to MedicalSummary (immutable history) and dropped as a note on the case.',
  })
  generate(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.medical.generateSummary(user, id);
  }

  @Get('cases/:id/summary')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Latest medical summary for the case (or null if not yet generated).' })
  latest(@Param('id') id: string) {
    return this.medical.latestSummary(id);
  }

  @Get('cases/:id/summaries')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Full history of medical summaries for the case (oldest first).' })
  history(@Param('id') id: string) {
    return this.medical.listSummaries(id);
  }
}
