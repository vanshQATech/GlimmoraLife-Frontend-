import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query,
} from '@nestjs/common';
import {
  ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags,
} from '@nestjs/swagger';
import { ProposalStatus, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { AgentService } from './agent.service';
import { CreateProposalDto, ProposalDocDto } from './dto/create-proposal.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';

@ApiTags('agent')
@ApiBearerAuth()
@Roles(Role.agent, Role.admin)
@Controller('agent')
export class AgentController {
  constructor(private readonly agent: AgentService) {}

  // ---- proposals ----

  @Get('proposals')
  @ApiOperation({ summary: 'List proposals owned by the calling agent.' })
  @ApiQuery({ name: 'status', required: false, enum: ['Draft', 'Sent', 'Accepted', 'Expired', 'Converted', 'Withdrawn'] })
  list(@CurrentUser() user: AuthUser, @Query('status') status?: string) {
    return this.agent.listProposals(user, { status: status as ProposalStatus | undefined });
  }

  @Post('proposals')
  @Audit({ action: 'proposal.create', resourceType: 'proposal' })
  @ApiOperation({ summary: 'Create a new proposal (status: Draft).' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateProposalDto) {
    return this.agent.createProposal(user, dto);
  }

  @Get('proposals/:id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Fetch one proposal by id (must belong to caller).' })
  getOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.agent.getProposal(user, id);
  }

  @Patch('proposals/:id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'proposal.update', resourceType: 'proposal' })
  @ApiOperation({ summary: 'Update status / plan / notes / validUntil; optionally append documents.' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateProposalDto,
  ) {
    return this.agent.updateProposal(user, id, dto);
  }

  @Delete('proposals/:id')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'proposal.delete', resourceType: 'proposal' })
  @ApiOperation({ summary: 'Delete a Draft proposal. Sent/Accepted proposals must use status=Withdrawn instead.' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.agent.deleteProposal(user, id);
  }

  @Post('proposals/:id/documents')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'proposal.addDocuments', resourceType: 'proposal' })
  @ApiOperation({ summary: 'Append one or more documents (base64 dataUrl) to a proposal.' })
  addDocs(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { documents: ProposalDocDto[] },
  ) {
    return this.agent.addDocuments(user, id, body?.documents ?? []);
  }

  // ---- assigned customers (derived from proposals) ----

  @Get('clients')
  @ApiOperation({
    summary: 'List the agent\'s assigned customers, aggregated across proposals.',
    description: 'Returns one row per unique customer email with proposal count, last interaction timestamp, and a breakdown of statuses.',
  })
  clients(@CurrentUser() user: AuthUser) {
    return this.agent.listClients(user);
  }
}
