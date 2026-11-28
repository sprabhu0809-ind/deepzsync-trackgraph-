import { createFileRoute } from "@tanstack/react-router";
import { CompanyDirectory } from "@/components/app/CompanyDirectory";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/home")({
  head: () =>
    pageHead(
      "Pan-India Produce Hubs",
      "Explore 20 Indian food and vegetable origins shipping to Tamil Nadu with CNF/NFC supply-chain tracking.",
    ),
  component: HomePage,
});
function HomePage() {
  return <CompanyDirectory home />;
}
