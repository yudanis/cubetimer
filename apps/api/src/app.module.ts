import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { SentryGlobalFilter, SentryModule } from "@sentry/nestjs/setup";

import { DebugController } from "./debug/debug.controller";
import { HealthController } from "./health/health.controller";
import { PrismaService } from "./prisma/prisma.service";
import { SolvesController } from "./solves/solves.controller";

@Module({
  imports: [SentryModule.forRoot()],
  controllers: [HealthController, SolvesController, DebugController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: SentryGlobalFilter,
    },
    PrismaService,
  ],
})
export class AppModule {}
