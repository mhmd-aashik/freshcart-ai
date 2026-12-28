import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { HealthResponseDto } from "./health-response.dto";

const SERVICE_NAME = "freshcart-ai-api";
const SERVICE_VERSION = "1.0.0";

@ApiTags("health")
@Controller("health")
export class HealthController {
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
}
