import { createFileRoute } from "@tanstack/react-router";
import { DelegatesPanel } from "@/components/delegates-panel";

export const Route = createFileRoute("/_app/delegates")({
  component: DelegatesPage,
});

function DelegatesPage() {
  return <DelegatesPanel />;
}
