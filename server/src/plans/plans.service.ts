import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Plan, PlanCategory, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePlanDto, PlanCategoryWire } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';

const CATEGORY_OUT: Record<PlanCategory, string> = {
  Life: 'Life',
  Health: 'Health',
  Accident: 'Accident',
  Critical_Illness: 'Critical Illness',
  Other: 'Other',
};

function categoryIn(s: PlanCategoryWire | string): PlanCategory {
  switch (s) {
    case 'Life':              return 'Life';
    case 'Health':            return 'Health';
    case 'Accident':          return 'Accident';
    case 'Critical Illness':  return 'Critical_Illness';
    case 'Other':             return 'Other';
    default: throw new Error(`Unknown plan category: ${s}`);
  }
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  // -------- list / get --------

  async list() {
    const rows = await this.prisma.plan.findMany({
      orderBy: [{ active: 'desc' }, { popular: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map(this.serialize);
  }

  async getOne(id: string) {
    const p = await this.prisma.plan.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('plan not found');
    return this.serialize(p);
  }

  // -------- create / update / delete --------

  async create(dto: CreatePlanDto) {
    const slug = await this.resolveSlug(dto.slug, dto.name);
    const created = await this.prisma.plan.create({
      data: {
        slug,
        name: dto.name,
        category: categoryIn(dto.category),
        cover: dto.cover,
        premium: dto.premium,
        monthlyPremium: dto.monthlyPremium ?? undefined,
        quarterlyPremium: dto.quarterlyPremium ?? undefined,
        yearlyPremium: dto.yearlyPremium ?? undefined,
        description: dto.description,
        tagline: dto.tagline,
        features: dto.features ?? [],
        targetUsers: dto.targetUsers,
        minAge: dto.minAge,
        maxAge: dto.maxAge,
        popular: dto.popular ?? false,
        active: true,
      },
    });
    return this.serialize(created);
  }

  async update(id: string, dto: UpdatePlanDto) {
    const existing = await this.prisma.plan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('plan not found');

    const data: Prisma.PlanUpdateInput = {
      name: dto.name ?? undefined,
      category: dto.category ? categoryIn(dto.category) : undefined,
      cover: dto.cover ?? undefined,
      premium: dto.premium ?? undefined,
      monthlyPremium: dto.monthlyPremium ?? undefined,
      quarterlyPremium: dto.quarterlyPremium ?? undefined,
      yearlyPremium: dto.yearlyPremium ?? undefined,
      description: dto.description ?? undefined,
      tagline: dto.tagline ?? undefined,
      features: dto.features ?? undefined,
      targetUsers: dto.targetUsers ?? undefined,
      minAge: dto.minAge ?? undefined,
      maxAge: dto.maxAge ?? undefined,
      popular: dto.popular ?? undefined,
      active: dto.active ?? undefined,
    };

    if (dto.slug && dto.slug !== existing.slug) {
      const conflict = await this.prisma.plan.findUnique({ where: { slug: dto.slug } });
      if (conflict) throw new ConflictException('slug already in use');
      data.slug = dto.slug;
    }

    const updated = await this.prisma.plan.update({ where: { id }, data });
    return this.serialize(updated);
  }

  async remove(id: string) {
    const existing = await this.prisma.plan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('plan not found');
    await this.prisma.plan.delete({ where: { id } });
    return { ok: true as const };
  }

  // -------- helpers --------

  /** If user provided a slug, validate uniqueness; otherwise auto-generate (with -2/-3 suffix on collision). */
  private async resolveSlug(provided: string | undefined, name: string): Promise<string> {
    if (provided) {
      const conflict = await this.prisma.plan.findUnique({ where: { slug: provided } });
      if (conflict) throw new ConflictException('slug already in use');
      return provided;
    }
    const base = slugify(name);
    if (!base) throw new ConflictException('cannot auto-generate slug from name');
    let candidate = base;
    let n = 2;
    while (await this.prisma.plan.findUnique({ where: { slug: candidate } })) {
      candidate = `${base}-${n++}`;
      if (n > 50) throw new ConflictException('could not find a free slug');
    }
    return candidate;
  }

  private serialize = (p: Plan) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: CATEGORY_OUT[p.category],
    cover: p.cover,
    premium: p.premium,
    monthlyPremium:   p.monthlyPremium   ? Number(p.monthlyPremium)   : undefined,
    quarterlyPremium: p.quarterlyPremium ? Number(p.quarterlyPremium) : undefined,
    yearlyPremium:    p.yearlyPremium    ? Number(p.yearlyPremium)    : undefined,
    description: p.description,
    tagline: p.tagline ?? undefined,
    features: p.features ?? [],
    targetUsers: p.targetUsers,
    minAge: p.minAge,
    maxAge: p.maxAge,
    active: p.active,
    popular: p.popular,
    createdAt: p.createdAt.getTime(),
  });
}
