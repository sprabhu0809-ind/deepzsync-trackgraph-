import { createFileRoute, redirect } from "@tanstack/react-router";
import { pageHead } from "@/components/app/seo";
export const Route = createFileRoute("/partners/$partnerId")({
  head: () =>
    pageHead(
      "Company Directory Redirect",
      "Regional food hub company profiles in the updated Pan-India directory.",
    ),
  beforeLoad: () => {
    throw redirect({ to: "/companies" });
  },
});
