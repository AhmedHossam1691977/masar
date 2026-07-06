import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/supervisor-delegates")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: typeof search.mode === "string" ? search.mode : "supervisors",
  }),
  beforeLoad: ({ search }) => {
    throw redirect({
      to: search.mode === "delegates" ? "/delegates" : "/supervisors",
    });
  },
});
