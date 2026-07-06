import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, LogOut, Moon, Sun, Languages } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { notificationsApi } from "@/lib/api";
import { asArray } from "@/components/module-page";

export function TopBar() {
  const { user, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { resolved, setTheme } = useTheme();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const listRes = await notificationsApi.list({ isRead: 'false', limit: 100 });
        const list = asArray(listRes);
        setUnreadCount(list.length);
      } catch (err) {
        console.warn("Failed to fetch unread notifications count:", err);
      }
    };
    fetchUnread();
    
    const interval = setInterval(fetchUnread, 8000);
    return () => clearInterval(interval);
  }, []);

  const initials =
    user?.name
      ?.split(" ")
      .map((s) => s[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() ?? "U";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-3 backdrop-blur">
      <SidebarTrigger />
      <div className="flex-1" />

      <Button
        variant="ghost"
        size="icon"
        aria-label={t("common.language")}
        onClick={() => setLocale(locale === "en" ? "ar" : "en")}
      >
        <Languages className="h-4 w-4" />
        <span className="ms-1 text-xs font-medium uppercase">{locale}</span>
      </Button>

      <Button
        variant="ghost"
        size="icon"
        aria-label={t("common.theme")}
        onClick={() => setTheme(resolved === "dark" ? "light" : "dark")}
      >
        {resolved === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Button>

      <Button
        variant="ghost"
        size="icon"
        aria-label={t("nav.notifications")}
        onClick={() => navigate({ to: "/notifications" })}
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white leading-none">
            {unreadCount}
          </span>
        )}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="ms-1 flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-accent">
            <Avatar className="h-8 w-8">
              {user?.profileImage ? (
                <AvatarImage src={user.profileImage} alt={user.name} />
              ) : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden text-start sm:block">
              <div className="text-xs font-semibold leading-tight">
                {user?.name ?? "—"}
              </div>
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {user?.roleName ?? user?.role ?? "—"}
              </div>
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span className="text-sm">{user?.name ?? "—"}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {user?.email ?? user?.phone ?? "—"}
              </span>
              <Badge variant="secondary" className="mt-1 w-fit text-[10px]">
                {user?.roleName ?? user?.role ?? "—"}
              </Badge>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>
            {t("nav.profile")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/change-password" })}>
            {t("nav.changePassword")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
            {t("nav.settings")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={async () => {
              await logout();
              navigate({ to: "/login", replace: true });
            }}
            className="text-destructive focus:text-destructive"
          >
            <LogOut className="me-2 h-4 w-4" />
            {t("auth.signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
