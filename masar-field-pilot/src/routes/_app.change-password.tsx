import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { api, ApiError, setToken } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_app/change-password")({
  component: ChangePasswordPage,
});

function ChangePasswordPage() {
  const { t } = useI18n();
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (next.length < 6) return setError(t("auth.passwordShort"));
    if (next !== confirm) return setError(t("auth.passwordMismatch"));
    setSubmitting(true);
    try {
      await api("/auth/change-password", {
        method: "PATCH",
        body: {
          currentPassword: current,
          newPassword: next,
          confirmPassword: confirm,
        },
      });
      toast.success(t("auth.changeCta"));
      // Backend invalidates existing tokens by bumping tokenVersion.
      setToken(null);
      await refresh();
      navigate({ to: "/login", replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Change password failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("auth.changePwTitle")}</CardTitle>
          <p className="text-xs text-muted-foreground">{t("auth.changePwSub")}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current">{t("auth.currentPassword")}</Label>
              <Input
                id="current"
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="next">{t("auth.newPassword")}</Label>
              <Input
                id="next"
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">{t("auth.confirmPassword")}</Label>
              <Input
                id="confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>

            {error && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.changeCta")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
