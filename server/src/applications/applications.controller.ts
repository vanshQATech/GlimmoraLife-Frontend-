import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { PatchApplicationDto } from './dto/patch-application.dto';

@ApiTags('applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly apps: ApplicationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all applications (sorted by createdAt desc).' })
  @ApiResponse({ status: 200, description: 'Application[]' })
  async list() {
    return this.apps.list();
  }

  @Post()
  @Audit({ action: 'application.create', resourceType: 'application' })
  @ApiOperation({ summary: 'Create a new application. Computes risk score + completeness on insert.' })
  async create(@Body() dto: CreateApplicationDto, @CurrentUser() user: AuthUser) {
    return this.apps.create(dto, user);
  }

  @Get(':id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Fetch one application by id.' })
  async getOne(@Param('id') id: string) {
    return this.apps.getOne(id);
  }

  @Get(':id/decisions')
  @ApiParam({ name: 'id' })
  @ApiOperation({
    summary: 'List the append-only underwriting decision chain for one application.',
    description: 'Returns every decision ever made on this case, including manager overrides. Used by the regulator portal for evidence packs.',
  })
  async listDecisions(@Param('id') id: string) {
    return this.apps.listDecisions(id);
  }

  @Patch(':id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'application.patch', resourceType: 'application' })
  @ApiOperation({
    summary: 'Mutate application via action dispatcher.',
    description: `Body must include "action": one of decide | addDocuments | advanceStage | requestDocument | resolveDocument | addNote.

- decide: { status: "Approved"|"Rejected"|"Need Info"|"Pending", comment?, decidedBy? }
- addDocuments: { documents: UploadedDoc[] }
- advanceStage: { stage: CaseStage, by?, note? }
- requestDocument: { label, requestedBy: "ops"|"medical"|"underwriter", requestedByName?, reason? }
- resolveDocument: { reqId }
- addNote: { role, by?, text }`,
  })
  async patch(
    @Param('id') id: string,
    @Body() dto: PatchApplicationDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.apps.patch(id, dto, user);
  }
}
