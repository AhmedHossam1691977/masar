import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";

const searchSchema = z.object({
  identifier: z.string().optional().default(""),
});

export const Route = createFileRoute("/_auth/verify-reset")({
  validateSearch: (search) => searchSchema.parse(search),
  component: VerifyResetPage,
});

function VerifyResetPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { identifier } = Route.useSearch();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    // Verification happens together with password reset on the next step.
    navigate({ to: "/reset-password", search: { identifier, code } });
    setSubmitting(false);
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">{t("auth.verifyTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("auth.verifySub")}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="code">{t("auth.resetCode")}</Label>
          <Input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>

        <Button type="submit" className="w-full" disabled={submitting || !code.trim()}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.verifyCta")}
        </Button>

        <div className="text-center">
          <Link to="/login" className="text-sm font-medium text-primary hover:underline">
            {t("auth.backToLogin")}
          </Link>
        </div>
      </form>
    </div>
  );
}
