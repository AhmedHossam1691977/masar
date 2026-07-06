import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Bell,
  CheckSquare,
  MapPin,
  MessageSquare,
  Car,
  Fuel,
  Package,
  Users,
  Building2,
  UserCog,
  Building,
  Shield,
  ScrollText,
  Settings,
  UserCircle,
  KeyRound,
  ClipboardList,
  LogOut,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";

interface NavItem {
  labelKey: string;
  to: string;
  icon: LucideIcon;
  /** Any of these permissions grants visibility. Empty = always visible. */
  anyPerm?: string[];
  /** Roles that always see this item regardless of permissions. */
  roles?: string[];
}

interface NavGroup {
  labelKey: string;
  items: NavItem[];
}

const groups: NavGroup[] = [
  {
    labelKey: "nav.overview",
    items: [
      { labelKey: "nav.dashboard", to: "/dashboard", icon: LayoutDashboard },
      { labelKey: "nav.notifications", to: "/notifications", icon: Bell },
    ],
  },
  {
    labelKey: "nav.operations",
    items: [
      { labelKey: "nav.tasks", to: "/tasks", icon: CheckSquare },
      { labelKey: "nav.orders", to: "/orders", icon: ClipboardList, anyPerm: ["orders.view"] },
      { labelKey: "nav.myOrders", to: "/my-orders", icon: ClipboardList, anyPerm: ["orders.update"], roles: ["representative"] },
      { labelKey: "nav.tracking", to: "/tracking", icon: MapPin },
      { labelKey: "nav.delegates", to: "/users", icon: Users, roles: ["supervisor"] },
    ],
  },
  {
    labelKey: "nav.fleet",
    items: [
      { labelKey: "nav.vehicles", to: "/vehicles", icon: Car, roles: ["superadmin", "admin", "supervisor"] },
      { labelKey: "nav.myVehicle", to: "/vehicles/handovers", icon: Car, roles: ["representative"] },
    ],
  },
  {
    labelKey: "nav.inventory",
    items: [{ labelKey: "nav.assets", to: "/assets", icon: Package, anyPerm: ["assets.view", "assets.manage"] }],
  },
  {
    labelKey: "nav.organization",
    items: [
      { labelKey: "nav.users", to: "/users", icon: Users, anyPerm: ["users.view", "users.manage"] },
      { labelKey: "nav.branches", to: "/branches", icon: Building2, anyPerm: ["branches.manage"] },
      {
        labelKey: "nav.supervisors",
        to: "/supervisors",
        icon: UserCog,
        anyPerm: ["supervisor_delegates.manage"],
      },
      {
        labelKey: "nav.delegatesMapping",
        to: "/delegates",
        icon: Users,
        anyPerm: ["supervisor_delegates.manage"],
      },
      { labelKey: "nav.organizationSettings", to: "/organization", icon: Building, anyPerm: ["organization.manage"] },
    ],
  },
  {
    labelKey: "nav.security",
    items: [
      { labelKey: "nav.roles", to: "/roles", icon: Shield, anyPerm: ["roles.manage", "permissions.manage"] },
      { labelKey: "nav.audit", to: "/audit", icon: ScrollText, anyPerm: ["audit.view"] },
    ],
  },
];

interface AppSidebarProps {
  side?: "left" | "right";
}

export function AppSidebar({ side = "left" }: AppSidebarProps) {
  const { t } = useI18n();
  const { state } = useSidebar();
  const { hasAnyPermission, hasRole, logout } = useAuth();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const tooltipSide = side === "right" ? "left" : "right";

  return (
    <Sidebar collapsible="icon" side={side}>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <span className="text-sm font-black">M</span>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{t("app.name")}</div>
              <div className="truncate text-xs text-muted-foreground">
                {t("app.tagline")}
              </div>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => {
          const visibleItems = group.items.filter((it) => {
            if (it.roles && it.roles.length > 0) {
              const hasReqRole = it.roles.some((r) => hasRole(r as never));
              if (!hasReqRole) return false;
            }

            const isAdm = hasRole("superadmin") || hasRole("admin");
            if (isAdm) return true;

            if (it.anyPerm && it.anyPerm.length > 0) {
              return hasAnyPermission(it.anyPerm);
            }

            return true;
          });
          if (visibleItems.length === 0) return null;
          return (
            <SidebarGroup key={group.labelKey}>
              <SidebarGroupLabel>{t(group.labelKey)}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const active = pathname === item.to || pathname.startsWith(item.to + "/");
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={`${item.to}-${item.labelKey}`}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={{ children: t(item.labelKey), side: tooltipSide }}
                        >
                          <Link to={item.to} className="flex items-center gap-2">
                            <Icon className="h-4 w-4 shrink-0" />
                            {!collapsed && <span className="truncate">{t(item.labelKey)}</span>}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => void logout()}
              tooltip={{ children: t("auth.signOut"), side: tooltipSide }}
              className="text-red-600 hover:text-red-700 hover:bg-red-50/50 dark:hover:bg-red-950/20 w-full"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate font-medium">{t("auth.signOut")}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <div className="mt-2 text-center text-[10px] text-muted-foreground">
            v0.1 · {new Date().getFullYear()}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
