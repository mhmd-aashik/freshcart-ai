import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import { MOCK_CATEGORIES } from "@/lib/categories/mock-categories";

import { CategoryManagement } from "./CategoryManagement";

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }

  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.scrollIntoView = () => {};

  if (typeof globalThis.ResizeObserver === "undefined") {
    class ResizeObserverStub implements ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }

    globalThis.ResizeObserver = ResizeObserverStub;
  }
});

function renderDashboard(initialCategories = MOCK_CATEGORIES) {
  const user = userEvent.setup();

  render(<CategoryManagement initialCategories={initialCategories} />);

  return { user };
}

function getDesktopTable(): HTMLElement {
  return screen.getByRole("table", { name: "Categories" });
}

function getSummaryRegion(): HTMLElement {
  return screen.getByRole("region", { name: "Category summary" });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getDesktopRow(categoryName: string): HTMLElement {
  return within(getDesktopTable()).getByRole("row", {
    name: new RegExp(`^${escapeRegExp(categoryName)}`),
  });
}

async function openRowAction(
  user: ReturnType<typeof userEvent.setup>,
  categoryName: string,
  actionName: "Edit" | "Delete",
): Promise<void> {
  const row = getDesktopRow(categoryName);

  await user.click(
    within(row).getByRole("button", {
      name: `Actions for ${categoryName}`,
    }),
  );
  await user.click(await screen.findByRole("menuitem", { name: actionName }));
}

async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  comboboxName: string,
  optionName: string,
): Promise<void> {
  await user.click(screen.getByRole("combobox", { name: comboboxName }));
  await user.click(await screen.findByRole("option", { name: optionName }));
}

describe("CategoryManagement", () => {
  it("renders the heading, summaries, first page, and controlled pagination", async () => {
    const { user } = renderDashboard();

    expect(
      screen.getByRole("heading", { level: 1, name: "Categories" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add category" }),
    ).toBeInTheDocument();

    const summary = getSummaryRegion();
    expect(within(summary).getByText("25")).toBeInTheDocument();
    expect(within(summary).getByText("20")).toBeInTheDocument();
    expect(within(summary).getByText("5")).toBeInTheDocument();
    expect(
      screen.getByText(/Showing 1–10 of 25 categories/),
    ).toBeInTheDocument();

    expect(getDesktopRow("Vegetables")).toBeInTheDocument();
    expect(getDesktopRow("Leafy Greens")).toBeInTheDocument();

    const previous = screen.getByRole("button", { name: "Previous" });
    const next = screen.getByRole("button", { name: "Next" });
    expect(previous).toBeDisabled();
    expect(next).toBeEnabled();

    await user.click(next);

    expect(
      screen.getByText(/Showing 11–20 of 25 categories/),
    ).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(getDesktopRow("Cheese")).toBeInTheDocument();
    expect(previous).toBeEnabled();

    await user.click(previous);
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();

    await selectOption(user, "Rows per page", "20");
    expect(
      screen.getByText(/Showing 1–20 of 25 categories/),
    ).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByText(/Showing 21–25 of 25 categories/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("filters by search, status, and parent category and clears filters", async () => {
    const { user } = renderDashboard();

    const search = screen.getByLabelText("Search categories");
    await user.type(search, "citrus");

    expect(screen.getByText(/Showing 1–1 of 1 category/)).toBeInTheDocument();
    const table = getDesktopTable();
    expect(within(table).getByText("Citrus Fruits")).toBeInTheDocument();
    expect(within(table).queryByText("Vegetables")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Clear filters" }),
    ).toBeInTheDocument();

    await user.clear(search);
    await selectOption(user, "Status", "Inactive");
    expect(screen.getByText(/Showing 1–5 of 5 categories/)).toBeInTheDocument();
    expect(
      within(getDesktopTable()).getByText("Household"),
    ).toBeInTheDocument();
    expect(within(getDesktopTable()).getByText("Yogurt")).toBeInTheDocument();

    await selectOption(user, "Status", "All statuses");
    await selectOption(user, "Parent category", "Vegetables");
    expect(screen.getByText(/Showing 1–3 of 3 categories/)).toBeInTheDocument();
    const filteredTable = getDesktopTable();
    expect(within(filteredTable).getByText("Leafy Greens")).toBeInTheDocument();
    expect(
      within(filteredTable).getByText("Tomatoes & Peppers"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.getByText(/Showing 1–10 of 25 categories/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Search categories")).toHaveValue("");
  });

  it("sorts with controlled TanStack Table sorting state", async () => {
    const { user } = renderDashboard();
    const table = getDesktopTable();

    await user.click(
      within(table).getByRole("button", { name: "Sort by name" }),
    );

    const nameHeader = within(table).getByRole("button", {
      name: "Sort by name",
    });
    expect(nameHeader.closest("th")).toHaveAttribute("aria-sort", "ascending");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Bakery");

    await user.click(nameHeader);
    expect(nameHeader.closest("th")).toHaveAttribute("aria-sort", "descending");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Yogurt");
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
  });

  it("validates create fields and duplicate slugs", async () => {
    const { user } = renderDashboard();

    await user.click(screen.getByRole("button", { name: "Add category" }));
    const dialog = await screen.findByRole("dialog", { name: "Add category" });

    await user.click(
      within(dialog).getByRole("button", { name: "Create category" }),
    );
    expect(
      await within(dialog).findByText("Category name is required"),
    ).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText("Name"), "Test category");
    await user.type(within(dialog).getByLabelText("Slug"), "Bad Slug");
    await user.type(
      within(dialog).getByLabelText("Image URL"),
      "ftp://example.com/image.jpg",
    );
    const sortOrder = within(dialog).getByLabelText("Sort order");
    await user.clear(sortOrder);
    await user.type(sortOrder, "-1");
    await user.click(
      within(dialog).getByRole("button", { name: "Create category" }),
    );

    expect(
      await within(dialog).findByText(
        "Use lowercase letters, numbers, and single hyphens only",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Image URL must start with http:// or https://"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Sort order must be a whole number"),
    ).toBeInTheDocument();

    await user.clear(within(dialog).getByLabelText("Name"));
    await user.type(within(dialog).getByLabelText("Name"), "Seasonal Bundles");
    await user.clear(within(dialog).getByLabelText("Slug"));
    await user.type(within(dialog).getByLabelText("Slug"), "seasonal-bundles");
    await user.clear(within(dialog).getByLabelText("Image URL"));
    await user.clear(sortOrder);
    await user.type(sortOrder, "0");
    await user.click(
      within(dialog).getByRole("button", { name: "Create category" }),
    );

    expect(
      await within(dialog).findByText(
        "A category with this slug already exists",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Add category" }),
    ).toBeInTheDocument();
  });

  it("creates a category with a generated slug and updates summaries", async () => {
    const { user } = renderDashboard();

    await user.click(screen.getByRole("button", { name: "Add category" }));
    const dialog = await screen.findByRole("dialog", { name: "Add category" });

    await user.type(within(dialog).getByLabelText("Name"), "Fresh Herbs");
    expect(within(dialog).getByText(/fresh-herbs/)).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Create category" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Add category" }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Fresh Herbs.*was created/)).toBeInTheDocument();
    expect(within(getSummaryRegion()).getByText("26")).toBeInTheDocument();
    expect(
      within(getDesktopTable()).getByText("Fresh Herbs"),
    ).toBeInTheDocument();
    expect(
      within(getDesktopTable()).getByText("fresh-herbs"),
    ).toBeInTheDocument();
  });

  it("edits a category and blocks deactivating a category with active children", async () => {
    const { user } = renderDashboard();

    await openRowAction(user, "Vegetables", "Edit");
    const dialog = await screen.findByRole("dialog", { name: "Edit category" });
    const nameInput = within(dialog).getByLabelText("Name");

    expect(nameInput).toHaveValue("Vegetables");
    expect(within(dialog).getByLabelText("Slug")).toHaveValue("vegetables");

    await user.click(within(dialog).getByRole("checkbox", { name: "Active" }));
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    );
    expect(
      await within(dialog).findByText(
        "Deactivate its active subcategories first",
      ),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("checkbox", { name: "Active" }));
    await user.clear(nameInput);
    await user.type(nameInput, "Fresh Vegetables");
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "Edit category" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByText(/Fresh Vegetables.*was updated/),
    ).toBeInTheDocument();
    expect(getDesktopRow("Fresh Vegetables")).toBeInTheDocument();
  });

  it("blocks deleting a category with active children and deletes a leaf", async () => {
    const { user } = renderDashboard();

    await openRowAction(user, "Vegetables", "Delete");
    const blockedDialog = await screen.findByRole("alertdialog", {
      name: /Delete.*Vegetables/,
    });
    expect(
      within(blockedDialog).getByText(/3 active subcategories/),
    ).toBeInTheDocument();
    expect(
      within(blockedDialog).queryByRole("button", { name: "Delete category" }),
    ).not.toBeInTheDocument();
    await user.click(
      within(blockedDialog).getByRole("button", { name: "Close" }),
    );

    await openRowAction(user, "Leafy Greens", "Delete");
    const confirmDialog = await screen.findByRole("alertdialog", {
      name: /Delete.*Leafy Greens/,
    });
    await user.click(
      within(confirmDialog).getByRole("button", { name: "Delete category" }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("alertdialog", { name: /Leafy Greens/ }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Leafy Greens.*was deleted/)).toBeInTheDocument();
    const summary = getSummaryRegion();
    expect(within(summary).getByText("24")).toBeInTheDocument();
    expect(within(summary).getByText("19")).toBeInTheDocument();
    expect(
      within(getDesktopTable()).queryByText("Leafy Greens"),
    ).not.toBeInTheDocument();
  });

  it("shows an empty filtered state and recovers by clearing filters", async () => {
    const { user } = renderDashboard();

    await user.type(screen.getByLabelText("Search categories"), "zzzz");

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "No categories match your filters",
      }),
    ).toBeInTheDocument();

    const clearButtons = screen.getAllByRole("button", {
      name: "Clear filters",
    });
    await user.click(clearButtons[0]);

    expect(
      screen.getByText(/Showing 1–10 of 25 categories/),
    ).toBeInTheDocument();
    expect(getDesktopTable()).toBeInTheDocument();
  });

  it("renders the empty dataset state and supports opening the create dialog", async () => {
    const { user } = renderDashboard([]);

    expect(
      screen.getByRole("heading", { level: 3, name: "No categories yet" }),
    ).toBeInTheDocument();
    expect(within(getSummaryRegion()).getAllByText("0")).toHaveLength(3);

    await user.click(
      screen.getAllByRole("button", { name: "Add category" })[0],
    );
    expect(
      await screen.findByRole("dialog", { name: "Add category" }),
    ).toBeInTheDocument();
  });
});
