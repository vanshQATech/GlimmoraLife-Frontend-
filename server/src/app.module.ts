import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ApplicationsModule } from './applications/applications.module';
import { AgentModule } from './agent/agent.module';
import { OpsModule } from './ops/ops.module';
import { MedicalModule } from './medical/medical.module';
import { UnderwriterModule } from './underwriter/underwriter.module';
import { ManagerModule } from './manager/manager.module';
import { AdminModule } from './admin/admin.module';
import { PlansModule } from './plans/plans.module';
import { AiModule } from './ai/ai.module';
import { ClaimsModule } from './claims/claims.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { HealthModule } from './health/health.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      // 600/min/IP is generous for normal usage but lets test scripts run a
      // full smoke pass (~120 calls) without tripping. Login + OTP endpoints
      // override this to 5/min via @Throttle({ strict: ... }).
      { name: 'default', ttl: 60_000, limit: 600 },
      { name: 'strict',  ttl: 60_000, limit: 5  },
    ]),
    PrismaModule,
    IntegrationsModule,
    HealthModule,
    AuthModule,
    ApplicationsModule,
    AgentModule,
    OpsModule,
    MedicalModule,
    UnderwriterModule,
    ManagerModule,
    AdminModule,
    PlansModule,
    AiModule,
    ClaimsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
