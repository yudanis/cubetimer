import { Body, Controller, Get, Post, Query } from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

type Penalty = "none" | "+2" | "dnf";

interface CreateSolveBody {
  scramble?: string;
  timeMs?: number;
  penalty?: Penalty;
  sessionId?: string;
}

@Controller("solves")
export class SolvesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query("sessionId") sessionId?: string) {
    return this.prisma.solve.findMany({
      where: sessionId ? { sessionId } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Post()
  async create(@Body() body: CreateSolveBody) {
    const penalty: Penalty = body.penalty ?? "none";
    const timeMs = Math.max(0, Math.round(Number(body.timeMs ?? 0)));

    const effectiveMs =
      penalty === "dnf" ? -1 : timeMs + (penalty === "+2" ? 2000 : 0);

    return this.prisma.solve.create({
      data: {
        scramble: String(body.scramble ?? ""),
        timeMs,
        penalty,
        effectiveMs,
        sessionId: body.sessionId ?? "default",
      },
    });
  }
}
