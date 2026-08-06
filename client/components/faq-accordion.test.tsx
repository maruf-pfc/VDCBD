import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FaqAccordion } from "./faq-accordion";

// Mock @tanstack/react-query
vi.mock("@tanstack/react-query", () => ({
  useQuery: vi.fn(),
}));

// Mock hooks
vi.mock("@/hooks/useTranslation", () => ({
  useTranslation: () => ({ language: "en" }),
}));

import { useQuery } from "@tanstack/react-query";

const mockUseQuery = useQuery as unknown as { mockReturnValue: (val: unknown) => void };

describe("FaqAccordion Component", () => {
  it("renders fallback FAQs when query returns no data", () => {
    mockUseQuery.mockReturnValue({
      data: null,
      isLoading: false,
    });

    render(<FaqAccordion />);

    expect(screen.getByText("What services does Victory Design & Construction Ltd offer?")).toBeInTheDocument();
  });

  it("expands FAQ answer when question heading is clicked", () => {
    mockUseQuery.mockReturnValue({
      data: null,
      isLoading: false,
    });

    render(<FaqAccordion />);

    const questionButton = screen.getByText("What services does Victory Design & Construction Ltd offer?");
    fireEvent.click(questionButton);

    expect(screen.getByText(/We offer a wide range of engineering and construction solutions/i)).toBeInTheDocument();
  });
});
