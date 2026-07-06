import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { api, ApiError } from "@/lib/api";

export const Route = createFileRoute("/_auth/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!identifier.trim()) {
      setError(t("auth.identifierRequired"));
      return;
    }
    setSubmitting(true);
    try {
      await api("/auth/forgot-password", {
        method: "POST",
        auth: false,
        body: { identifier: identifier.trim() },
      });
    } catch (err) {
      // Neutral response regardless — do not leak account existence.
      if (err instanceof ApiError && err.status >= 500) {
        setError("Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
    }
    toast.success(t("auth.checkYourInbox"));
    navigate({
      to: "/verify-reset",
      search: { identifier: identifier.trim() },
    });
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight">{t("auth.forgotTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("auth.forgotSub")}</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="identifier">{t("auth.identifier")}</Label>
          <Input
            id="identifier"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </div>

        {error && (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.sendCode")}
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
