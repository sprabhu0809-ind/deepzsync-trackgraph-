import { createFileRoute } from "@tanstack/react-router";
import { CompanyDirectory } from "@/components/app/CompanyDirectory";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/companies")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  head: () =>
    pageHead(
      "Companies & Food Hubs",
      "Search 20 regional produce hubs by origin city and product category across India to Tamil Nadu.",
    ),
  component: CompaniesPage,
});
function CompaniesPage() {
  const { q } = Route.useSearch();
  return <CompanyDirectory initialQuery={q ?? ""} />;
}
