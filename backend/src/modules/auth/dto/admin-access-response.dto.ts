import { ApiProperty } from "@nestjs/swagger";

export class AdminAccessResponseDto {
  @ApiProperty({ example: true })
  readonly authorized: boolean;

  @ApiProperty({ format: "uuid" })
  readonly userId: string;

  @ApiProperty({ enum: ["admin"], example: "admin" })
  readonly role: "admin";

  constructor(userId: string) {
    this.authorized = true;
    this.userId = userId;
    this.role = "admin";
  }
}
