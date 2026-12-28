import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CategoryImage } from "./CategoryImage";

const SAMPLE_IMAGE =
  "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E";

describe("CategoryImage", () => {
  it("renders initials when no image URL is available", () => {
    const { container } = render(
      <CategoryImage src={null} name="Dairy & Eggs" />,
    );

    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("DE");
  });

  it("renders the image when a source is provided", () => {
    const { container } = render(
      <CategoryImage src={SAMPLE_IMAGE} name="Vegetables" />,
    );

    const image = container.querySelector("img");

    expect(image).not.toBeNull();
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("src", SAMPLE_IMAGE);
  });

  it("falls back to initials when the image fails to load", () => {
    const { container } = render(
      <CategoryImage src={SAMPLE_IMAGE} name="Snacks" />,
    );

    const image = container.querySelector("img");

    expect(image).not.toBeNull();

    if (image) {
      fireEvent.error(image);
    }

    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("SN");
  });

  it("uses a leaf icon fallback when a name has no initials", () => {
    const { container } = render(<CategoryImage src={null} name="!!!" />);

    expect(container).not.toHaveTextContent("!");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
