import { ApiProperty } from "@nestjs/swagger";

export class ReadinessResponseDto {
  @ApiProperty({ example: "ok", description: "Readiness status" })
  readonly status: "ok";

  @ApiProperty({
    example: "freshcart-ai-api",
    description: "Service identifier",
  })
  readonly service: string;

  @ApiProperty({ example: "1.0.0", description: "Service semantic version" })
  readonly version: string;

  @ApiProperty({ example: "up", description: "Database connectivity status" })
  readonly database: "up";

  @ApiProperty({
    example: "2026-12-28T00:00:00.000Z",
    description: "Current server time (ISO 8601)",
  })
  readonly timestamp: string;

  constructor(
    status: "ok",
    service: string,
    version: string,
    database: "up",
    timestamp: string,
  ) {
    this.status = status;
    this.service = service;
    this.version = version;
    this.database = database;
    this.timestamp = timestamp;
  }
}
