import { ApiProperty } from "@nestjs/swagger";

export class HealthResponseDto {
  @ApiProperty({ example: "ok", description: "Health of the API service" })
  readonly status: "ok";

  @ApiProperty({
    example: "freshcart-ai-api",
    description: "Service identifier",
  })
  readonly service: string;

  @ApiProperty({ example: "1.0.0", description: "Service semantic version" })
  readonly version: string;

  @ApiProperty({
    example: "2026-12-28T00:00:00.000Z",
    description: "Current server time (ISO 8601)",
  })
  readonly timestamp: string;

  constructor(
    status: "ok",
    service: string,
    version: string,
    timestamp: string,
  ) {
    this.status = status;
    this.service = service;
    this.version = version;
    this.timestamp = timestamp;
  }
}
