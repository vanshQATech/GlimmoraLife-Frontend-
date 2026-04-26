import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { UnderwriterService } from './underwriter.service';
import { ApproveDto, RejectDto, ReferDto, SendBackToMedicalDto } from './dto/decision.dto';
import { AddUwNoteDto } from './dto/note.dto';
import { RequestInfoDto } from './dto/request-info.dto';

@ApiTags('underwriter')
@ApiBearerAuth()
@Roles(Role.underwriter, Role.manager, Role.admin)
@Controller('underwriter')
export class UnderwriterController {
  constructor(private readonly uw: UnderwriterService) {}

  // ---- queue ----

  @Get('cases')
  @ApiQuery({ name: 'view', required: false, enum: ['all', 'high_risk', 'auto_approve', 'senior_review', 'referred'] })
  @ApiQuery({ name: 'onlyMine', required: false, type: Boolean, description: 'Filter to cases assigned to the calling underwriter (no-op until assignment is enabled).' })
  @ApiOperation({
    summary: 'Underwriter queue — applications in `uw_review` (or `referred` if view=referred), each enriched with a structured risk breakdown.',
  })
  cases(
    @CurrentUser() user: AuthUser,
    @Query('view') view?: 'all' | 'high_risk' | 'auto_approve' | 'senior_review' | 'referred',
    @Query('onlyMine') onlyMine?: boolean,
  ) {
    return this.uw.cases({ view, onlyMine: !!onlyMine }, user);
  }

  @Get('cases/stats')
  @ApiOperation({ summary: 'Counters for the UW dashboard (total, ready-to-decide, high-risk, referred).' })
  stats() {
    return this.uw.caseStats();
  }

  @Get('cases/:id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Full UW case detail — application + risk summary + latest medical summary inline.' })
  one(@Param('id') id: string) {
    return this.uw.getCase(id);
  }

  @Get('cases/:id/risk')
  @ApiParam({ name: 'id' })
  @ApiOperation({
    summary: 'Structured risk summary for one case.',
    description: 'Returns medical/financial/lifestyle bucket scores with drivers, recommendation tier, contradictions count, and a `readyToDecide` flag. Used by the UW UI to show the explainability panel.',
  })
  risk(@Param('id') id: string) {
    return this.uw.getRiskSummary(id);
  }

  @Get('cases/:id/decisions')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Append-only decision history (alias of /api/applications/:id/decisions for UW convenience).' })
  decisions(@Param('id') id: string) {
    return this.uw.listDecisions(id);
  }

  // ---- decisions ----

  @Post('cases/:id/approve')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.approve', resourceType: 'application' })
  @ApiOperation({
    summary: 'Approve the case (writes UnderwritingDecision row + transitions stage to `approved`).',
    description: 'Rejects with 400 if blockers exist (open doc requests, missing medical summary, completeness < 70%).',
  })
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ApproveDto) {
    return this.uw.approve(user, id, dto);
  }

  @Post('cases/:id/reject')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.reject', resourceType: 'application' })
  @ApiOperation({ summary: 'Reject the case (writes UnderwritingDecision row + transitions stage to `rejected`).' })
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RejectDto) {
    return this.uw.reject(user, id, dto);
  }

  @Post('cases/:id/refer')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.refer', resourceType: 'application' })
  @ApiOperation({ summary: 'Refer the case to a manager (advances stage to `referred`, writes a Referred decision row).' })
  refer(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ReferDto) {
    return this.uw.refer(user, id, dto);
  }

  @Post('cases/:id/send-back-to-medical')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.sendBackToMedical', resourceType: 'application' })
  @ApiOperation({ summary: 'Send case back to medical for clarification (`uw_review` → `medical_review`).' })
  sendBack(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SendBackToMedicalDto) {
    return this.uw.sendBackToMedical(user, id, dto);
  }

  // ---- ancillaries ----

  @Post('cases/:id/notes')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.addNote', resourceType: 'application' })
  @ApiOperation({ summary: 'Add an underwriter note (visible to medical, manager, regulator).' })
  note(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: AddUwNoteDto) {
    return this.uw.addNote(user, id, dto);
  }

  @Post('cases/:id/request-info')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'underwriter.requestInfo', resourceType: 'application' })
  @ApiOperation({ summary: 'Ask the customer for additional info (creates a missing-doc request, flips status to Need Info).' })
  requestInfo(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: RequestInfoDto) {
    return this.uw.requestInfo(user, id, dto);
  }
}
