import { createFileRoute } from "@tanstack/react-router";
import { CompanyDirectory } from "@/components/app/CompanyDirectory";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/partners/")({
  head: () =>
    pageHead(
      "Regional Partner Directory",
      "Regional fresh produce operators and food hub corridors into Tamil Nadu.",
    ),
  component: PartnersPage,
});
function PartnersPage() {
  return <CompanyDirectory />;
}
