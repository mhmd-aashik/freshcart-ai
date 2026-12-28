import { IsUUID } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class ProductVariantParamDto {
  @ApiProperty({
    description: "Product UUID",
    format: "uuid",
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: "Variant UUID owned by the product",
    format: "uuid",
  })
  @IsUUID()
  variantId!: string;
}
