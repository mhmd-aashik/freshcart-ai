import { IsUUID } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CategoryIdParamDto {
  @ApiProperty({
    description: "Category UUID",
    format: "uuid",
  })
  @IsUUID()
  id!: string;
}
