import { IsUUID } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ProductIdParamDto {
  @ApiProperty({
    description: "Product UUID",
    format: "uuid",
  })
  @IsUUID()
  id!: string;
}
