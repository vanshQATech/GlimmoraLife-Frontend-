import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ClaimStatus, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { ClaimsService } from './claims.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { PatchClaimDto } from './dto/patch-claim.dto';

@ApiTags('claims')
@ApiBearerAuth()
@Roles(Role.customer, Role.ops, Role.medical, Role.underwriter, Role.manager, Role.admin, Role.regulator)
@Controller('claims')
export class ClaimsController {
  constructor(private readonly claims: ClaimsService) {}

  @Get()
  @ApiQuery({ name: 'status', required: false, enum: ['Submitted', 'Under Review', 'Approved', 'Rejected', 'Need Info'] })
  @ApiQuery({ name: 'type',   required: false, enum: ['Health / Hospitalization', 'Critical Illness', 'Accident', 'Death', 'Other'] })
  @ApiOperation({
    summary: 'List claims. Customers see only their own; reviewers see all (with optional status/type filters).',
  })
  list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    const statusEnum = status ? this.statusFromWire(status) : undefined;
    return this.claims.list(user, { status: statusEnum, type });
  }

  @Post()
  @Audit({ action: 'claim.create', resourceType: 'claim' })
  @ApiOperation({ summary: 'File a new claim. Customers create their own; ops/admin can file on behalf.' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateClaimDto) {
    return this.claims.create(user, dto);
  }

  @Get(':id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Get one claim. Customers can only read their own.' })
  one(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.claims.getOne(user, id);
  }

  @Patch(':id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'claim.patch', resourceType: 'claim' })
  @ApiOperation({
    summary: 'Mutate a claim via action dispatcher.',
    description: `Body must include "action": one of:
- addDocuments  { documents: UploadedDoc[] } — customer uploads after Need Info
- validate      { note? } — ops sends Submitted → Under Review
- decide        { status: "Approved"|"Rejected", comment?, decidedBy?, amountApproved? } — UW/manager
- requestDocument { label, requestedBy: "ops"|"medical"|"underwriter", requestedByName?, reason? } — flips status to Need Info
- resolveDocument { reqId } — close a missing-doc request
- addNote       { role, by?, text } — any reviewer or customer
- setStatus     { status, comment? } — admin override only`,
  })
  patch(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: PatchClaimDto,
  ) {
    return this.claims.patch(user, id, dto);
  }

  // helper
  private statusFromWire(s: string): ClaimStatus | undefined {
    switch (s) {
      case 'Submitted':    return 'Submitted';
      case 'Under Review': return 'Under_Review';
      case 'Approved':     return 'Approved';
      case 'Rejected':     return 'Rejected';
      case 'Need Info':    return 'Need_Info';
      default: return undefined;
    }
  }
}
