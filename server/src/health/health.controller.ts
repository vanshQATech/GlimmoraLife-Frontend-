import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Liveness + Postgres reachability probe.' })
  async check() {
    const start = Date.now();
    let db: 'ok' | 'down' = 'ok';
    let dbLatencyMs: number | null = null;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbLatencyMs = Date.now() - start;
    } catch {
      db = 'down';
    }
    return {
      status: db === 'ok' ? 'ok' : 'degraded',
      service: 'glimmora-server',
      version: '0.1.0',
      uptimeSec: Math.round(process.uptime()),
      db,
      dbLatencyMs,
      now: new Date().toISOString(),
    };
  }
}
