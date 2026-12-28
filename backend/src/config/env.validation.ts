import { plainToInstance, Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from "class-validator";

export enum NodeEnvironment {
  Development = "development",
  Test = "test",
  Production = "production",
}

const BETTER_AUTH_SECRET_PLACEHOLDER =
  "replace-with-a-strong-random-secret-at-least-32-characters";

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (typeof value === "boolean") {
    return value;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return value;
};

const normalizeOrigin = ({ value }: { value: unknown }): unknown => {
  if (typeof value !== "string") {
    return value;
  }
  try {
    return new URL(value).origin;
  } catch {
    return value;
  }
};

export class EnvironmentVariables {
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  @Transform(normalizeOrigin)
  @IsUrl({
    require_tld: false,
    require_protocol: true,
    protocols: ["http", "https"],
  })
  FRONTEND_URL: string = "http://localhost:3000";

  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/, {
    message:
      "API_PREFIX must be a slash-separated lowercase path such as api/v1",
  })
  API_PREFIX: string = "api/v1";

  @Transform(toBoolean)
  @IsBoolean()
  SWAGGER_ENABLED: boolean = true;

  @IsString()
  @IsNotEmpty()
  @MinLength(32, {
    message: "BETTER_AUTH_SECRET must be at least 32 characters long",
  })
  BETTER_AUTH_SECRET: string = "";

  @Transform(normalizeOrigin)
  @IsUrl({
    require_tld: false,
    require_protocol: true,
    protocols: ["http", "https"],
  })
  BETTER_AUTH_URL: string = "";

  @IsUrl({
    require_tld: false,
    require_protocol: true,
    protocols: ["postgres", "postgresql"],
  })
  DATABASE_URL: string = "";

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  DATABASE_POOL_MIN: number = 2;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  DATABASE_POOL_MAX: number = 10;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, {
    NODE_ENV: NodeEnvironment.Development,
    PORT: 4000,
    FRONTEND_URL: "http://localhost:3000",
    API_PREFIX: "api/v1",
    SWAGGER_ENABLED: true,
    ...config,
  });

  const errors = validateSync(validatedConfig, {
    whitelist: true,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    const messages = errors
      .flatMap((error) => Object.values(error.constraints ?? {}))
      .join("; ");
    throw new Error(`Invalid environment configuration: ${messages}`);
  }

  if (validatedConfig.DATABASE_POOL_MIN > validatedConfig.DATABASE_POOL_MAX) {
    throw new Error(
      "Invalid environment configuration: DATABASE_POOL_MIN must be less than or equal to DATABASE_POOL_MAX",
    );
  }

  if (validatedConfig.BETTER_AUTH_SECRET === BETTER_AUTH_SECRET_PLACEHOLDER) {
    throw new Error(
      "Invalid environment configuration: BETTER_AUTH_SECRET must be a generated secret, not the .env.example placeholder",
    );
  }

  if (
    validatedConfig.NODE_ENV === NodeEnvironment.Production &&
    !validatedConfig.BETTER_AUTH_URL.startsWith("https://")
  ) {
    throw new Error(
      "Invalid environment configuration: BETTER_AUTH_URL must use https in production",
    );
  }

  return validatedConfig;
}
