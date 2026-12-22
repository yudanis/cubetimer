import "./instrument";
import "reflect-metadata";

import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module";

async function bootstrap(): Promise<void> {
  const logger = new Logger("cubetimer-api");
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  const port = Number(process.env.PORT ?? 4001);
  await app.listen(port);

  logger.log(`CubeTimer API listening on port ${port}`);
}

bootstrap().catch((error: unknown) => {
  new Logger("cubetimer-api").error(
    "Failed to start CubeTimer API",
    error instanceof Error ? error.stack : String(error),
  );
  process.exit(1);
});
