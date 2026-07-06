import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { FloatingChatWidget } from "@/components/floating-chat-widget";
import { TopBar } from "@/components/top-bar";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { useContinuousTracking } from "@/hooks/use-continuous-tracking";
import { useOrderNotifications } from "@/hooks/use-order-notifications";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { token, loading, user } = useAuth();
  const { dir, t } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const sidebarSide = dir === "rtl" ? "right" : "left";

  useContinuousTracking(user, token);
  useOrderNotifications(token);

  useEffect(() => {
    if (!loading && !token) {
      navigate({ to: "/login", replace: true });
    } else if (!loading && token && user?.forceResetPassword && !pathname.includes("/change-password")) {
      navigate({ to: "/change-password", replace: true });
    }
  }, [token, loading, user?.forceResetPassword, pathname, navigate]);

  if (loading || !token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        {t("common.loading")}
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full" dir={dir}>
        <AppSidebar side={sidebarSide} />
        <SidebarInset className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 p-4 md:p-6">
            <Outlet />
          </main>
          <FloatingChatWidget />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
