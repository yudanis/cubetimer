import { Controller, Get, HttpException, HttpStatus } from "@nestjs/common";

/**
 * Development-only endpoint used to generate a real error that Sentry and
 * HealOps can observe. Disabled unless ENABLE_TEST_ERRORS=true.
 */
@Controller("debug")
export class DebugController {
  @Get("error")
  triggerError(): never {
    if (process.env.ENABLE_TEST_ERRORS !== "true") {
      throw new HttpException("Test endpoints disabled", HttpStatus.NOT_FOUND);
    }

    const error = new Error(
      "CubeTimer demo error: null session accessed while saving a solve",
    );
    error.name = "DemoNullSessionError";
    throw error;
  }
}
