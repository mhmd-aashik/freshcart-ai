"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  getAssignableParentOptions,
  hasNonDeletedChildren,
} from "@/lib/categories/category-table";
import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_IMAGE_URL_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_NO_PARENT_VALUE,
  CATEGORY_SORT_ORDER_MAX,
  createCategoryFormSchema,
  createEditCategoryFormSchema,
  toCategoryFormValues,
  validateCategoryBusinessRules,
} from "@/lib/validation/categories";
import type {
  Category,
  CategoryFormMode,
  CategoryFormValues,
} from "@/types/categories";

export type CategoryFormDialogProps = {
  open: boolean;
  mode: CategoryFormMode;
  category: Category | null;
  categories: readonly Category[];
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CategoryFormValues) => void;
};

type CategoryFormProps = {
  mode: CategoryFormMode;
  category: Category | null;
  categories: readonly Category[];
  onCancel: () => void;
  onSubmit: (values: CategoryFormValues) => void;
};

type FieldErrorProps = {
  id: string;
  message?: string;
};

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
  categories,
  onCancel,
  onSubmit,
}: CategoryFormProps) {
  const isEditing = mode === "edit" && category !== null;
  const schema = isEditing
    ? createEditCategoryFormSchema(category?.imageUrl)
    : createCategoryFormSchema;
  const {
    control,
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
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
  const parentOptions = getAssignableParentOptions(categories, category);
  const hasChildren =
    isEditing && category
      ? hasNonDeletedChildren(categories, category.id)
      : false;
  const generatedSlug =
    !isEditing && slugValue.trim().length === 0
      ? normalizeCategorySlug(nameValue)
      : null;

  const handleValidSubmit = (values: CategoryFormValues): void => {
    const businessErrors = validateCategoryBusinessRules({
      categories,
      values,
      mode,
      editingCategoryId: category?.id,
    });
    let hasErrors = false;

    if (businessErrors.slug) {
      setError("slug", { type: "manual", message: businessErrors.slug });
      hasErrors = true;
    }

    if (businessErrors.parentId) {
      setError("parentId", {
        type: "manual",
        message: businessErrors.parentId,
      });
      hasErrors = true;
    }

    if (businessErrors.isActive) {
      setError("isActive", {
        type: "manual",
        message: businessErrors.isActive,
      });
      hasErrors = true;
    }

    if (businessErrors.form) {
      setError("root", { type: "manual", message: businessErrors.form });
      hasErrors = true;
    }

    if (hasErrors) {
      return;
    }

    onSubmit(values);
  };

  const parentHelpText = hasChildren
    ? "Categories with subcategories must remain top-level."
    : "Optional. Only top-level categories can be parents.";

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
          disabled={hasChildren}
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
            {parentOptions.map((option) => (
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
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {isEditing ? "Save changes" : "Create category"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CategoryFormDialog({
  open,
  mode,
  category,
  categories,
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
            categories={categories}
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
