import { createFileRoute } from "@tanstack/react-router";
import { SupervisorsPanel } from "@/components/supervisors-panel";

export const Route = createFileRoute("/_app/supervisors")({
  component: SupervisorsPage,
});

function SupervisorsPage() {
  return <SupervisorsPanel />;
}
