import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import { DatabaseService } from "../../database/database.service";
import { Public } from "../auth/decorators/public.decorator";
import { HealthResponseDto } from "./health-response.dto";
import { ReadinessResponseDto } from "./readiness-response.dto";

const SERVICE_NAME = "freshcart-ai-api";
const SERVICE_VERSION = "1.0.0";

@ApiTags("health")
@Public()
@Controller("health")
export class HealthController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get()
  @ApiOperation({ summary: "Check API health" })
  @ApiOkResponse({
    description: "API is healthy",
    type: HealthResponseDto,
  })
  getHealth(): HealthResponseDto {
    return new HealthResponseDto(
      "ok",
      SERVICE_NAME,
      SERVICE_VERSION,
      new Date().toISOString(),
    );
  }

  @Get("ready")
  @ApiOperation({ summary: "Check API readiness, including database access" })
  @ApiOkResponse({
    description: "API and database are ready",
    type: ReadinessResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description:
      "Database is unavailable. Returns the standard error envelope with code SERVICE_UNAVAILABLE.",
  })
  async getReadiness(): Promise<ReadinessResponseDto> {
    const databaseReady = await this.databaseService.isReady();
    if (!databaseReady) {
      throw new ServiceUnavailableException({
        code: "SERVICE_UNAVAILABLE",
        message: "Service is not ready",
      });
    }

    return new ReadinessResponseDto(
      "ok",
      SERVICE_NAME,
      SERVICE_VERSION,
      "up",
      new Date().toISOString(),
    );
  }
}
