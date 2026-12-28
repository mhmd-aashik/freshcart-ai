import { ApiProperty } from "@nestjs/swagger";

import { USER_ROLE_VALUES, type UserRole } from "../../../database/schema/auth";
import type { AuthenticatedUser } from "../auth.types";

export class CurrentUserDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty({ format: "email" })
  readonly email: string;

  @ApiProperty()
  readonly emailVerified: boolean;

  @ApiProperty({ type: String, nullable: true })
  readonly image: string | null;

  @ApiProperty({ enum: [...USER_ROLE_VALUES] })
  readonly role: UserRole;

  @ApiProperty({ type: String, format: "date-time" })
  readonly createdAt: Date;

  @ApiProperty({ type: String, format: "date-time" })
  readonly updatedAt: Date;

  constructor(user: AuthenticatedUser) {
    this.id = user.id;
    this.name = user.name;
    this.email = user.email;
    this.emailVerified = user.emailVerified;
    this.image = user.image;
    this.role = user.role;
    this.createdAt = user.createdAt;
    this.updatedAt = user.updatedAt;
  }
}
