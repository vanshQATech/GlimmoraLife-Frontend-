import {
  Body, Controller, Delete, Get, HttpCode, Param, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Audit } from '../common/decorators/audit.decorator';
import { PlansService } from './plans.service';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

@ApiTags('plans')
@Controller('plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List all plans (active and inactive). Returns shape used by the frontend\'s `AdminPlan[]` type.',
    description: 'Public — the customer plan-picker page reads this without auth. Sorting: active first, then popular, then newest.',
  })
  list() {
    return this.plans.list();
  }

  @Public()
  @Get(':id')
  @ApiParam({ name: 'id' })
  @ApiOperation({ summary: 'Fetch one plan by id.' })
  one(@Param('id') id: string) {
    return this.plans.getOne(id);
  }

  @ApiBearerAuth()
  @Roles(Role.admin)
  @Post()
  @Audit({ action: 'plan.create', resourceType: 'plan' })
  @ApiOperation({ summary: 'Create a plan (admin only). Auto-generates slug from name if omitted.' })
  create(@Body() dto: CreatePlanDto) {
    return this.plans.create(dto);
  }

  @ApiBearerAuth()
  @Roles(Role.admin)
  @Patch(':id')
  @ApiParam({ name: 'id' })
  @Audit({ action: 'plan.update', resourceType: 'plan' })
  @ApiOperation({ summary: 'Update a plan (any subset of fields).' })
  update(@Param('id') id: string, @Body() dto: UpdatePlanDto) {
    return this.plans.update(id, dto);
  }

  @ApiBearerAuth()
  @Roles(Role.admin)
  @Delete(':id')
  @HttpCode(200)
  @ApiParam({ name: 'id' })
  @Audit({ action: 'plan.delete', resourceType: 'plan' })
  @ApiOperation({ summary: 'Hard-delete a plan. Use PATCH `{ active: false }` if you only want to hide it.' })
  remove(@Param('id') id: string) {
    return this.plans.remove(id);
  }
}
