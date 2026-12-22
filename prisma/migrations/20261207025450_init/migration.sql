-- CreateTable
CREATE TABLE "Solve" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL DEFAULT 'default',
    "scramble" TEXT NOT NULL,
    "timeMs" INTEGER NOT NULL,
    "penalty" TEXT NOT NULL DEFAULT 'none',
    "effectiveMs" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Solve_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Solve_sessionId_createdAt_idx" ON "Solve"("sessionId", "createdAt");
