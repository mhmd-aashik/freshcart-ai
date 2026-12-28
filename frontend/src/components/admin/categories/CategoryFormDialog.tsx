"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORY_SLUG_MAX_LENGTH,
  normalizeCategorySlug,
} from "@/lib/categories/category-slug";
import { getCategoryFormErrors } from "@/lib/categories/category-errors";
import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_IMAGE_URL_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_NO_PARENT_VALUE,
  CATEGORY_SORT_ORDER_MAX,
  createCategoryFormSchema,
  editCategoryFormSchema,
  toCategoryFormValues,
} from "@/lib/validation/categories";
import type {
  CategoryFormField,
  CategoryFormFieldErrors,
  CategoryFormMode,
  CategoryFormValues,
  CategoryResponse,
} from "@/types/categories";

export type CategoryFormDialogProps = {
  open: boolean;
  mode: CategoryFormMode;
  category: CategoryResponse | null;
  parentOptions: CategoryResponse[];
  parentOptionsLoading?: boolean;
  parentOptionsError?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
};

type CategoryFormProps = {
  mode: CategoryFormMode;
  category: CategoryResponse | null;
  parentOptions: CategoryResponse[];
  parentOptionsLoading: boolean;
  parentOptionsError: boolean;
  onCancel: () => void;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
};

type FieldErrorProps = {
  id: string;
  message?: string;
};

const FORM_FIELDS: readonly CategoryFormField[] = [
  "name",
  "slug",
  "description",
  "imageUrl",
  "parentId",
  "isActive",
  "sortOrder",
];

function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} role="alert" className="text-body-sm text-destructive">
      {message}
    </p>
  );
}

function describedBy(
  ...ids: Array<string | undefined | false>
): string | undefined {
  const resolved = ids.filter((id): id is string => Boolean(id));
  return resolved.length > 0 ? resolved.join(" ") : undefined;
}

function CategoryForm({
  mode,
  category,
  parentOptions,
  parentOptionsLoading,
  parentOptionsError,
  onCancel,
  onSubmit,
}: CategoryFormProps) {
  const isEditing = mode === "edit" && category !== null;
  const schema = isEditing ? editCategoryFormSchema : createCategoryFormSchema;
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toCategoryFormValues(category ?? undefined),
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const nameValue = useWatch({ control, name: "name" });
  const slugValue = useWatch({ control, name: "slug" });
  const parentIdValue = useWatch({ control, name: "parentId" });
  const isActiveValue = useWatch({ control, name: "isActive" });

  const currentParentId = category?.parentId ?? null;
  const assignableParentOptions = parentOptions.filter(
    (option) =>
      option.id !== category?.id &&
      (option.isActive || option.id === currentParentId),
  );
  const generatedSlug =
    !isEditing && slugValue.trim().length === 0
      ? normalizeCategorySlug(nameValue)
      : null;

  const applyFieldErrors = (fieldErrors: CategoryFormFieldErrors): boolean => {
    let hasFieldErrors = false;

    for (const field of FORM_FIELDS) {
      const message = fieldErrors[field];

      if (message) {
        setError(field, { type: "manual", message });
        hasFieldErrors = true;
      }
    }

    return hasFieldErrors;
  };

  const handleValidSubmit = async (
    values: CategoryFormValues,
  ): Promise<void> => {
    try {
      await onSubmit(values);
    } catch (error: unknown) {
      const { fieldErrors, formError } = getCategoryFormErrors(
        error,
        isEditing ? "update" : "create",
      );
      const hasFieldErrors = applyFieldErrors(fieldErrors);

      if (formError) {
        setError("root", { type: "manual", message: formError });
      } else if (!hasFieldErrors) {
        setError("root", {
          type: "manual",
          message: "We couldn't save the category. Please try again.",
        });
      }
    }
  };

  const parentHelpText = parentOptionsLoading
    ? "Loading parent categories…"
    : parentOptionsError
      ? "Parent categories couldn't be loaded. You can still save without changing the parent."
      : "Optional. Only active top-level categories can be parents.";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(handleValidSubmit)}
      className="space-y-5"
    >
      <div className="space-y-2">
        <Label htmlFor="category-name">Name</Label>
        <Input
          id="category-name"
          autoComplete="off"
          maxLength={CATEGORY_NAME_MAX_LENGTH}
          placeholder="Fresh Vegetables"
          disabled={isSubmitting}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy(errors.name && "category-name-error")}
          {...register("name")}
        />
        <FieldError id="category-name-error" message={errors.name?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-slug">Slug</Label>
        <Input
          id="category-slug"
          autoComplete="off"
          maxLength={CATEGORY_SLUG_MAX_LENGTH}
          placeholder="fresh-vegetables"
          className="font-mono"
          disabled={isSubmitting}
          aria-invalid={errors.slug ? true : undefined}
          aria-describedby={describedBy(
            "category-slug-help",
            errors.slug && "category-slug-error",
          )}
          {...register("slug")}
        />
        <p
          id="category-slug-help"
          className="text-caption text-muted-foreground"
        >
          {isEditing ? (
            "Use lowercase letters, numbers, and single hyphens."
          ) : generatedSlug ? (
            <>
              Leave blank to use the generated slug:{" "}
              <code className="font-mono text-foreground">{generatedSlug}</code>
            </>
          ) : (
            "Leave blank to generate from the name, or enter lowercase letters, numbers, and single hyphens."
          )}
        </p>
        <FieldError id="category-slug-error" message={errors.slug?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-description">Description</Label>
        <Textarea
          id="category-description"
          rows={3}
          maxLength={CATEGORY_DESCRIPTION_MAX_LENGTH}
          placeholder="Optional short description for shoppers."
          disabled={isSubmitting}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy(
            "category-description-help",
            errors.description && "category-description-error",
          )}
          {...register("description")}
        />
        <p
          id="category-description-help"
          className="text-caption text-muted-foreground"
        >
          Optional, up to{" "}
          {CATEGORY_DESCRIPTION_MAX_LENGTH.toLocaleString("en-US")} characters.
        </p>
        <FieldError
          id="category-description-error"
          message={errors.description?.message}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-image-url">Image URL</Label>
        <Input
          id="category-image-url"
          type="url"
          inputMode="url"
          autoComplete="off"
          maxLength={CATEGORY_IMAGE_URL_MAX_LENGTH}
          placeholder="https://example.com/category.jpg"
          disabled={isSubmitting}
          aria-invalid={errors.imageUrl ? true : undefined}
          aria-describedby={describedBy(
            "category-image-url-help",
            errors.imageUrl && "category-image-url-error",
          )}
          {...register("imageUrl")}
        />
        <p
          id="category-image-url-help"
          className="text-caption text-muted-foreground"
        >
          Optional HTTP or HTTPS image URL.
        </p>
        <FieldError
          id="category-image-url-error"
          message={errors.imageUrl?.message}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-parent">Parent category</Label>
        <Select
          value={parentIdValue}
          onValueChange={(value) => {
            setValue("parentId", value, {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
          disabled={isSubmitting || parentOptionsLoading}
        >
          <SelectTrigger
            id="category-parent"
            className="w-full"
            aria-invalid={errors.parentId ? true : undefined}
            aria-describedby={describedBy(
              "category-parent-help",
              errors.parentId && "category-parent-error",
            )}
          >
            <SelectValue placeholder="No parent (top-level)" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CATEGORY_NO_PARENT_VALUE}>
              No parent (top-level)
            </SelectItem>
            {assignableParentOptions.map((option) => (
              <SelectItem
                key={option.id}
                value={option.id}
                disabled={!option.isActive && option.id !== parentIdValue}
              >
                {option.name}
                {option.isActive ? "" : " (inactive)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p
          id="category-parent-help"
          className="text-caption text-muted-foreground"
        >
          {parentHelpText}
        </p>
        <FieldError
          id="category-parent-error"
          message={errors.parentId?.message}
        />
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-3">
        <Checkbox
          id="category-active"
          checked={isActiveValue}
          disabled={isSubmitting}
          onCheckedChange={(checked) => {
            setValue("isActive", checked === true, {
              shouldDirty: true,
              shouldValidate: true,
            });
          }}
          aria-invalid={errors.isActive ? true : undefined}
          aria-describedby={describedBy(
            "category-active-help",
            errors.isActive && "category-active-error",
          )}
        />
        <div className="space-y-1">
          <Label htmlFor="category-active" className="cursor-pointer">
            Active
          </Label>
          <p
            id="category-active-help"
            className="text-caption text-muted-foreground"
          >
            Active categories are visible in the storefront; inactive categories
            are hidden.
          </p>
          <FieldError
            id="category-active-error"
            message={errors.isActive?.message}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="category-sort-order">Sort order</Label>
        <Input
          id="category-sort-order"
          type="number"
          inputMode="numeric"
          min={0}
          max={CATEGORY_SORT_ORDER_MAX}
          step={1}
          disabled={isSubmitting}
          aria-invalid={errors.sortOrder ? true : undefined}
          aria-describedby={describedBy(
            "category-sort-order-help",
            errors.sortOrder && "category-sort-order-error",
          )}
          {...register("sortOrder")}
        />
        <p
          id="category-sort-order-help"
          className="text-caption text-muted-foreground"
        >
          Lower numbers appear first within the same parent.
        </p>
        <FieldError
          id="category-sort-order-error"
          message={errors.sortOrder?.message}
        />
      </div>

      <FieldError id="category-form-error" message={errors.root?.message} />

      <DialogFooter className="pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? (
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          ) : null}
          {isSubmitting
            ? isEditing
              ? "Saving…"
              : "Creating…"
            : isEditing
              ? "Save changes"
              : "Create category"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CategoryFormDialog({
  open,
  mode,
  category,
  parentOptions,
  parentOptionsLoading = false,
  parentOptionsError = false,
  onOpenChange,
  onSubmit,
}: CategoryFormDialogProps) {
  const isEditing = mode === "edit" && category !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(92svh,46rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit category" : "Add category"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the category details, parent, and storefront visibility."
              : "Create a category to organize products in your storefront."}
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <CategoryForm
            key={`${mode}-${category?.id ?? "new"}`}
            mode={mode}
            category={category}
            parentOptions={parentOptions}
            parentOptionsLoading={parentOptionsLoading}
            parentOptionsError={parentOptionsError}
            onCancel={() => {
              onOpenChange(false);
            }}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
