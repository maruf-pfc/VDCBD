import { describe, it, expect } from "vitest";

interface ServiceItem {
  title: string;
  category: string;
  iconName?: string;
}

function filterServices(services: ServiceItem[], selectedCategory: string): ServiceItem[] {
  return services.filter((service) => {
    if (selectedCategory === "all") return true;
    const cat = (service.category || "").toLowerCase();
    const title = (service.title || "").toLowerCase();
    if (selectedCategory === "web") {
      return (
        cat.includes("web") ||
        cat.includes("software") ||
        service.iconName === "code" ||
        service.iconName === "cms" ||
        service.iconName === "automation" ||
        title.includes("web") ||
        title.includes("cms") ||
        title.includes("automation") ||
        title.includes("mern") ||
        title.includes("dotnet") ||
        title.includes("wordpress") ||
        title.includes("webflow") ||
        title.includes("n8n")
      );
    }
    if (selectedCategory === "structural") {
      return (
        cat.includes("structur") ||
        cat.includes("detail") ||
        cat.includes("supervis") ||
        cat.includes("estimat") ||
        title.includes("structural") ||
        title.includes("steel") ||
        title.includes("rebar")
      );
    }
    return true;
  });
}

describe("Service Category Filtering", () => {
  const mockServices: ServiceItem[] = [
    { title: "Architectural Design & Revit Modeling", category: "Design", iconName: "architecture" },
    { title: "Structural Engineering & Analysis", category: "Structural", iconName: "beam" },
    { title: "Custom Web & Full-Stack Development", category: "Web & Software", iconName: "code" },
    { title: "CMS Website Design & Development", category: "Web & Software", iconName: "cms" },
    { title: "Workflow Automation & Systems Integration", category: "Web & Software", iconName: "automation" },
  ];

  it("returns all services when 'all' category is selected", () => {
    const result = filterServices(mockServices, "all");
    expect(result).toHaveLength(5);
  });

  it("returns only web and software services when 'web' category is selected", () => {
    const result = filterServices(mockServices, "web");
    expect(result).toHaveLength(3);
    expect(result.map((s) => s.title)).toEqual([
      "Custom Web & Full-Stack Development",
      "CMS Website Design & Development",
      "Workflow Automation & Systems Integration",
    ]);
  });

  it("returns structural services when 'structural' category is selected", () => {
    const result = filterServices(mockServices, "structural");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Structural Engineering & Analysis");
  });
});
