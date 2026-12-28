import { isApiError } from "@/lib/api/errors";
import type {
  CategoryFormField,
  CategoryFormFieldErrors,
} from "@/types/categories";

export type CategoryErrorContext =
  "list" | "detail" | "create" | "update" | "delete";

export type CategoryFormErrorResult = {
  fieldErrors: CategoryFormFieldErrors;
  formError: string | null;
};

const CATEGORY_FORM_FIELDS: readonly CategoryFormField[] = [
  "name",
  "slug",
  "description",
  "imageUrl",
  "parentId",
  "isActive",
  "sortOrder",
];

function isCategoryFormField(value: string): value is CategoryFormField {
  return CATEGORY_FORM_FIELDS.some((field) => field === value);
}

export function getCategoryErrorMessage(
  error: unknown,
  context: CategoryErrorContext = "list",
): string {
  if (!isApiError(error)) {
    return "We couldn't complete that request. Please try again.";
  }

  if (error.kind === "network" || error.status === null) {
    return "We couldn't reach the server. Check your connection and try again.";
  }

  if (error.kind === "invalid-response") {
    return "We received an unexpected response from the server. Please try again.";
  }

  if (error.kind === "invalid-request") {
    return "The request could not be sent. Please try again.";
  }

  const { status, code } = error;

  if (status === 400) {
    switch (code) {
      case "CATEGORY_INVALID_PARENT":
        return "The selected parent category is invalid or inactive.";
      case "CATEGORY_INVALID_HIERARCHY":
        return (
          error.message ||
          "The selected parent creates an invalid category hierarchy."
        );
      case "CATEGORY_INVALID_SLUG":
        return "Enter a valid lowercase slug containing letters, numbers, and single hyphens.";
      case "CATEGORY_UPDATE_EMPTY":
        return "Provide at least one field to update.";
      case "VALIDATION_ERROR":
        return "Please check the category details and try again.";
      default:
        return "The category request was invalid.";
    }
  }

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (status === 403) {
    return "You don't have permission to manage categories.";
  }

  if (status === 404) {
    return "This category no longer exists or is not visible.";
  }

  if (status === 409) {
    if (code === "CATEGORY_SLUG_CONFLICT") {
      return "A category with this slug already exists.";
    }

    if (code === "CATEGORY_HAS_ACTIVE_CHILDREN") {
      return context === "delete"
        ? "This category still has active subcategories. Deactivate or delete them first."
        : "Deactivate its active subcategories first.";
    }

    return "This change conflicts with another category update. Refresh and try again.";
  }

  if (status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }

  if (status >= 500) {
    return "Something went wrong on our side. Please try again.";
  }

  return "We couldn't complete that request. Please try again.";
}

export function getCategoryFormErrors(
  error: unknown,
  action: "create" | "update" | "delete" = "update",
): CategoryFormErrorResult {
  if (!isApiError(error)) {
    return {
      fieldErrors: {},
      formError: getCategoryErrorMessage(error, action),
    };
  }

  if (
    error.status === 400 &&
    error.code === "VALIDATION_ERROR" &&
    error.details.length > 0
  ) {
    const fieldErrors: CategoryFormFieldErrors = {};
    let hasUnmappedDetail = false;

    for (const detail of error.details) {
      if (detail.field && isCategoryFormField(detail.field)) {
        fieldErrors[detail.field] = detail.message || "This value is invalid.";
      } else {
        hasUnmappedDetail = true;
      }
    }

    const hasMappedFields = Object.keys(fieldErrors).length > 0;

    return {
      fieldErrors,
      formError:
        hasUnmappedDetail || !hasMappedFields
          ? "Please check the highlighted fields and try again."
          : null,
    };
  }

  switch (error.code) {
    case "CATEGORY_SLUG_CONFLICT":
      return {
        fieldErrors: {
          slug: "A category with this slug already exists.",
        },
        formError: null,
      };
    case "CATEGORY_INVALID_SLUG":
      return {
        fieldErrors: {
          slug: "Enter a valid lowercase slug containing letters, numbers, and single hyphens.",
        },
        formError: null,
      };
    case "CATEGORY_INVALID_PARENT":
      return {
        fieldErrors: {
          parentId: "Select an active parent category.",
        },
        formError: null,
      };
    case "CATEGORY_INVALID_HIERARCHY":
      return {
        fieldErrors: {
          parentId: error.message || "Choose a valid parent category.",
        },
        formError: null,
      };
    case "CATEGORY_HAS_ACTIVE_CHILDREN":
      return action === "delete"
        ? {
            fieldErrors: {},
            formError:
              "This category still has active subcategories. Deactivate or delete them first.",
          }
        : {
            fieldErrors: {
              isActive: "Deactivate its active subcategories first.",
            },
            formError: null,
          };
    case "CATEGORY_UPDATE_EMPTY":
      return {
        fieldErrors: {},
        formError: "No changes were provided.",
      };
    default:
      return {
        fieldErrors: {},
        formError: getCategoryErrorMessage(error, action),
      };
  }
}
