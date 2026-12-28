import { BadRequestException, ValidationPipe } from "@nestjs/common";
import type { ValidationError } from "class-validator";

export interface ValidationErrorDetail {
  field: string;
  message: string;
}

export const VALIDATION_ERROR_CODE = "VALIDATION_ERROR";

export function flattenValidationErrors(
  errors: readonly ValidationError[],
  parentPath = "",
): ValidationErrorDetail[] {
  return errors.flatMap((error) => {
    const field = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const ownDetails = Object.values(error.constraints ?? {}).map(
      (message) => ({
        field,
        message,
      }),
    );
    const childDetails = error.children
      ? flattenValidationErrors(error.children, field)
      : [];
    return [...ownDetails, ...childDetails];
  });
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BadRequestException({
        code: VALIDATION_ERROR_CODE,
        message: "Validation failed",
        details: flattenValidationErrors(errors),
      }),
  });
}
