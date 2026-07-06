import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_auth")({
  component: AuthLayout,
});

function AuthLayout() {
  const { token, loading } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && token) navigate({ to: "/dashboard", replace: true });
  }, [token, loading, navigate]);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, oklch(0.8 0.16 258 / 0.4), transparent 40%), radial-gradient(circle at 80% 80%, oklch(0.7 0.18 155 / 0.35), transparent 45%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary-foreground/15 backdrop-blur">
              <span className="text-lg font-black">M</span>
            </div>
            <span>{t("app.name")}</span>
          </div>
        </div>
        <div className="relative">
          <p className="max-w-md text-3xl font-semibold leading-tight">
            {t("app.tagline")}
          </p>
          <p className="mt-4 max-w-md text-sm text-primary-foreground/70">
            Coordinate branches, supervisors, and field delegates in one operational console.
          </p>
        </div>
        <div className="relative text-xs text-primary-foreground/60">
          © {new Date().getFullYear()} Masar
        </div>
      </div>

      <div className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
