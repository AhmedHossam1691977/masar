import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Bell,
  Car,
  CheckSquare,
  Fuel,
  MapPin,
  Package,
  User as UserIcon,
  UserCog,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { dashboardApi, usersApi, tasksApi, trackingApi, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { asArray } from "@/components/module-page";
import { LiveActivityFeed } from "@/components/live-activity-feed";

export const Route = createFileRoute("/_app/dashboard")({
  component: DashboardPage,
});

type CountMap = Record<string, number>;

interface DashboardSummary {
  users: { total: number; byStatus?: CountMap; byRole?: CountMap };
  branches: { total: number; byStatus?: CountMap };
  tasks: { total: number; active: number; byStatus?: CountMap; byPriority?: CountMap };
  vehicles: { total: number; byStatus?: CountMap };
  assets: { total: number; byStatus?: CountMap };
  fuelLogs?: { total: number; byApprovalStatus?: CountMap };
  tracking?: { today?: number };
  latestActivity?: { tasks?: any[]; fuelLogs?: any[] };
}

interface StatCardCfg {
  key: string;
  label: string;
  icon: LucideIcon;
  value: string | number;
  tint: string;
  helper: string;
  roles?: string[];
  anyPerm?: string[];
}

interface DetailRow {
  label: string;
  value: unknown;
}

interface DetailPayload {
  title: string;
  description?: string;
  rows?: DetailRow[];
  record?: Record<string, unknown>;
}

const emptySummary: DashboardSummary = {
  users: { total: 0, byStatus: {}, byRole: {} },
  branches: { total: 0, byStatus: {} },
  tasks: { total: 0, active: 0, byStatus: {}, byPriority: {} },
  vehicles: { total: 0, byStatus: {} },
  assets: { total: 0, byStatus: {} },
  fuelLogs: { total: 0, byApprovalStatus: {} },
  tracking: { today: 0 },
  latestActivity: { tasks: [], fuelLogs: [] },
};

const chartPalette = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2"];

const chartConfig = {
  value: { label: "Count", color: "#2563eb" },
  tasks: { label: "Tasks", color: "#2563eb" },
  vehicles: { label: "Vehicles", color: "#16a34a" },
  assets: { label: "Assets", color: "#f59e0b" },
  fuel: { label: "Fuel", color: "#dc2626" },
  tracking: { label: "Tracking", color: "#0891b2" },
} satisfies ChartConfig;

const toChartRows = (map: CountMap | undefined, translate: (value: string) => string) =>
  Object.entries(map || {}).map(([name, value]) => ({ name: translate(name), value: Number(value || 0) }));

const safeNumber = (value: unknown) => Number(value || 0);

const clickableCardClass =
  "cursor-pointer border-border/60 transition hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const openKeys = ["Enter", " "];

function DashboardPage() {
  const { t, tr } = useI18n();
  const { user, hasRole, hasAnyPermission } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary>(emptySummary);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const [activeSupervisorTab, setActiveSupervisorTab] = useState<'delegates' | 'tasks' | 'tracking' | 'supervisors' | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      setError("");
      try {
        const data = (await dashboardApi.summary()) as DashboardSummary;
        setSummary({
          ...emptySummary,
          ...data,
          users: { ...emptySummary.users, ...(data.users || {}) },
          branches: { ...emptySummary.branches, ...(data.branches || {}) },
          tasks: { ...emptySummary.tasks, ...(data.tasks || {}) },
          vehicles: { ...emptySummary.vehicles, ...(data.vehicles || {}) },
          assets: { ...emptySummary.assets, ...(data.assets || {}) },
          fuelLogs: { total: 0, byApprovalStatus: {}, ...(data.fuelLogs || {}) },
          tracking: { ...emptySummary.tracking, ...(data.tracking || {}) },
          latestActivity: { ...emptySummary.latestActivity, ...(data.latestActivity || {}) },
        });
      } catch (err) {
        console.error("[Dashboard stats error]:", err);
        setError(t("dash.loadFailed", "Failed to load dashboard statistics"));
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [t]);

  const totalDelegates = safeNumber(summary.users.byRole?.representative);
  const totalSupervisors = safeNumber(summary.users.byRole?.supervisor);
  const vehiclesInService =
    safeNumber(summary.vehicles.byStatus?.in_use) + safeNumber(summary.vehicles.byStatus?.assigned);
  const pendingFuel = safeNumber(summary.fuelLogs?.byApprovalStatus?.pending);
  const activeAssets =
    safeNumber(summary.assets.byStatus?.assigned) +
    safeNumber(summary.assets.byStatus?.in_use) +
    safeNumber(summary.assets.byStatus?.available);

  const stats: StatCardCfg[] = [
    {
      key: "users",
      label: t("dash.totalUsers"),
      icon: Users,
      value: summary.users.total,
      tint: "text-blue-600",
      helper: t("dash.peopleCoverage", "People coverage"),
      roles: ["superadmin", "admin"],
    },
    {
      key: "delegates",
      label: t("dash.totalDelegates"),
      icon: UserCog,
      value: totalDelegates,
      tint: "text-cyan-600",
      helper: t("dash.fieldTeam", "Field team"),
      roles: ["superadmin", "admin", "supervisor"],
    },
    {
      key: "tasks",
      label: t("dash.activeTasks"),
      icon: CheckSquare,
      value: summary.tasks.active,
      tint: "text-green-600",
      helper: t("dash.pendingWork", "Pending and in progress"),
    },
    {
      key: "vehicles",
      label: t("dash.vehiclesInService"),
      icon: Car,
      value: vehiclesInService,
      tint: "text-emerald-600",
      helper: t("dash.assignedFleet", "Assigned or in use"),
      anyPerm: ["vehicles.track", "vehicles.manage"],
    },
    {
      key: "fuel",
      label: t("dash.pendingFuel"),
      icon: Fuel,
      value: pendingFuel,
      tint: "text-amber-600",
      helper: t("dash.needsApproval", "Needs approval"),
      anyPerm: ["fuel.approve", "fuel.view"],
    },
    {
      key: "assets",
      label: t("dash.activeAssets"),
      icon: Package,
      value: activeAssets,
      tint: "text-violet-600",
      helper: t("dash.branchInventory", "Branch inventory"),
      anyPerm: ["assets.view", "assets.manage"],
    },
    {
      key: "tracking",
      label: t("dash.todayTracking"),
      icon: MapPin,
      value: summary.tracking?.today || 0,
      tint: "text-sky-600",
      helper: t("dash.locationSignals", "Location signals"),
    },
    {
      key: "supervisors",
      label: t("dash.totalSupervisors"),
      icon: UserCog,
      value: totalSupervisors,
      tint: "text-indigo-600",
      helper: t("dash.supervisionLayer", "Supervision layer"),
      roles: ["superadmin", "admin"],
    },
  ];

  const visibleStats = stats.filter((s) => {
    if (hasRole("superadmin")) return true;
    if (s.roles && s.roles.some((r) => hasRole(r as never))) return true;
    if (s.anyPerm && hasAnyPermission(s.anyPerm)) return true;
    if (!s.roles && !s.anyPerm) return true;
    return false;
  });

  const taskStatusRows = useMemo(() => toChartRows(summary.tasks.byStatus, tr), [summary.tasks.byStatus, tr]);
  const vehicleRows = useMemo(() => toChartRows(summary.vehicles.byStatus, tr), [summary.vehicles.byStatus, tr]);
  const fuelRows = useMemo(() => toChartRows(summary.fuelLogs?.byApprovalStatus, tr), [summary.fuelLogs?.byApprovalStatus, tr]);
  const priorityRows = useMemo(() => toChartRows(summary.tasks.byPriority, tr), [summary.tasks.byPriority, tr]);

  const operationsRows = [
    { name: tr("Users"), tasks: summary.users.total, vehicles: summary.branches.total },
    { name: tr("Tasks"), tasks: summary.tasks.total, vehicles: summary.tasks.active },
    { name: tr("Fleet"), tasks: summary.vehicles.total, vehicles: vehiclesInService },
    { name: tr("Assets"), tasks: summary.assets.total, vehicles: activeAssets },
    { name: tr("Fuel"), tasks: summary.fuelLogs?.total || 0, vehicles: pendingFuel },
    { name: tr("Tracking"), tasks: summary.tracking?.today || 0, vehicles: summary.tracking?.today || 0 },
  ];

  const mapRows = (map: CountMap | undefined) =>
    Object.entries(map || {}).map(([label, value]) => ({ label: tr(label), value }));

  const openDetail = (payload: DetailPayload) => setDetail(payload);

  const openStatDetail = (stat: StatCardCfg) => {
    const isSupervisor = hasRole("supervisor");
    const isSuperAdmin = hasRole("superadmin") || hasRole("admin");

    if (stat.key === "delegates" && (isSupervisor || isSuperAdmin)) {
      setActiveSupervisorTab("delegates");
      return;
    }
    if (stat.key === "supervisors" && isSuperAdmin) {
      setActiveSupervisorTab("supervisors");
      return;
    }

    if (isSupervisor) {
      if (stat.key === "tasks") {
        setActiveSupervisorTab("tasks");
        return;
      }
      if (stat.key === "tracking") {
        setActiveSupervisorTab("tracking");
        return;
      }
    }

    const rowsByKey: Record<string, DetailRow[]> = {
      users: [
        { label: t("dash.totalUsers"), value: summary.users.total },
        ...mapRows(summary.users.byStatus),
        ...mapRows(summary.users.byRole),
      ],
      delegates: [
        { label: t("dash.totalDelegates"), value: totalDelegates },
        { label: t("dash.totalSupervisors"), value: totalSupervisors },
        { label: t("dash.totalUsers"), value: summary.users.total },
      ],
      tasks: [
        { label: t("dash.activeTasks"), value: summary.tasks.active },
        { label: tr("Total"), value: summary.tasks.total },
        ...mapRows(summary.tasks.byStatus),
        ...mapRows(summary.tasks.byPriority),
      ],
      vehicles: [
        { label: t("dash.vehiclesInService"), value: vehiclesInService },
        { label: tr("Total"), value: summary.vehicles.total },
        ...mapRows(summary.vehicles.byStatus),
      ],
      fuel: [
        { label: t("dash.pendingFuel"), value: pendingFuel },
        { label: tr("Total"), value: summary.fuelLogs?.total || 0 },
        ...mapRows(summary.fuelLogs?.byApprovalStatus),
      ],
      assets: [
        { label: t("dash.activeAssets"), value: activeAssets },
        { label: tr("Total"), value: summary.assets.total },
        ...mapRows(summary.assets.byStatus),
      ],
      tracking: [
        { label: t("dash.todayTracking"), value: summary.tracking?.today || 0 },
      ],
      supervisors: [
        { label: t("dash.totalSupervisors"), value: totalSupervisors },
        { label: t("dash.totalDelegates"), value: totalDelegates },
        { label: t("dash.totalUsers"), value: summary.users.total },
      ],
    };

    openDetail({
      title: stat.label,
      description: stat.helper,
      rows: rowsByKey[stat.key] || [{ label: tr("Value"), value: stat.value }],
    });
  };

  const cardKeyHandler = (open: () => void) => (event: KeyboardEvent<HTMLElement>) => {
    if (!openKeys.includes(event.key)) return;
    event.preventDefault();
    open();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("dash.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("dash.hello")}, <span className="font-medium">{user?.name ?? "-"}</span>
            {" · "}
            <span className="uppercase tracking-wide">{user?.roleName ?? user?.role}</span> {t("dash.roleView")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="h-7 px-3">
            {t("dash.liveApi", "Live from /api/v1")}
          </Badge>
          {user?.branchName && (
            <Badge variant="secondary" className="h-7 px-3">
              {user.branchName}
            </Badge>
          )}
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {visibleStats.map((s) => {
          const Icon = s.icon;
          return (
            <Card
              key={s.key}
              role="button"
              tabIndex={0}
              className={clickableCardClass}
              onClick={() => openStatDetail(s)}
              onKeyDown={cardKeyHandler(() => openStatDetail(s))}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  {s.label}
                </CardTitle>
                <Icon className={`h-4 w-4 ${s.tint}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">{isLoading ? "..." : s.value}</div>
                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <ArrowUpRight className="h-3 w-3" />
                  {s.helper}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card
          role="button"
          tabIndex={0}
          className={`${clickableCardClass} xl:col-span-2`}
          onClick={() =>
            openDetail({
              title: t("dash.operationsPulse", "Operations pulse"),
              description: tr("Click for details"),
              rows: operationsRows.flatMap((row) => [
                { label: `${row.name} - ${tr("Primary")}`, value: row.tasks },
                { label: `${row.name} - ${tr("Secondary")}`, value: row.vehicles },
              ]),
            })
          }
          onKeyDown={cardKeyHandler(() =>
            openDetail({
              title: t("dash.operationsPulse", "Operations pulse"),
              description: tr("Click for details"),
              rows: operationsRows.flatMap((row) => [
                { label: `${row.name} - ${tr("Primary")}`, value: row.tasks },
                { label: `${row.name} - ${tr("Secondary")}`, value: row.vehicles },
              ]),
            }),
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">{t("dash.operationsPulse", "Operations pulse")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <AreaChart data={operationsRows} margin={{ left: 8, right: 8, top: 12 }}>
                <defs>
                  <linearGradient id="tasksFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.03} />
                  </linearGradient>
                  <linearGradient id="vehiclesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis width={34} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="tasks" type="monotone" stroke="#2563eb" fill="url(#tasksFill)" strokeWidth={2} />
                <Area dataKey="vehicles" type="monotone" stroke="#16a34a" fill="url(#vehiclesFill)" strokeWidth={2} />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          className={clickableCardClass}
          onClick={() =>
            openDetail({
              title: t("dash.fleetStatus", "Fleet status"),
              description: tr("Breakdown"),
              rows: vehicleRows.map((row) => ({ label: row.name, value: row.value })),
            })
          }
          onKeyDown={cardKeyHandler(() =>
            openDetail({
              title: t("dash.fleetStatus", "Fleet status"),
              description: tr("Breakdown"),
              rows: vehicleRows.map((row) => ({ label: row.name, value: row.value })),
            }),
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">{t("dash.fleetStatus", "Fleet status")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie data={vehicleRows} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={3}>
                  {vehicleRows.map((_, index) => (
                    <Cell key={index} fill={chartPalette[index % chartPalette.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card
          role="button"
          tabIndex={0}
          className={clickableCardClass}
          onClick={() =>
            openDetail({
              title: t("dash.tasksByStatus", "Tasks by status"),
              description: tr("Breakdown"),
              rows: taskStatusRows.map((row) => ({ label: row.name, value: row.value })),
            })
          }
          onKeyDown={cardKeyHandler(() =>
            openDetail({
              title: t("dash.tasksByStatus", "Tasks by status"),
              description: tr("Breakdown"),
              rows: taskStatusRows.map((row) => ({ label: row.name, value: row.value })),
            }),
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">{t("dash.tasksByStatus", "Tasks by status")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <BarChart data={taskStatusRows} margin={{ left: 8, right: 8, top: 12 }}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis width={32} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#2563eb" />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          className={clickableCardClass}
          onClick={() =>
            openDetail({
              title: t("dash.priorityMix", "Priority mix"),
              description: tr("Breakdown"),
              rows: priorityRows.map((row) => ({ label: row.name, value: row.value })),
            })
          }
          onKeyDown={cardKeyHandler(() =>
            openDetail({
              title: t("dash.priorityMix", "Priority mix"),
              description: tr("Breakdown"),
              rows: priorityRows.map((row) => ({ label: row.name, value: row.value })),
            }),
          )}
        >
          <CardHeader>
            <CardTitle className="text-base font-semibold">{t("dash.priorityMix", "Priority mix")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <BarChart data={priorityRows} layout="vertical" margin={{ left: 18, right: 16, top: 12 }}>
                <CartesianGrid horizontal={false} strokeDasharray="4 4" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={76} />
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} fill="#f59e0b" />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4">
        <ActivityCard
          title={t("dash.latestTasks", "Latest tasks")}
          emptyLabel={t("dash.noTasks")}
          icon={CheckSquare}
          rows={(summary.latestActivity?.tasks || []).map((task) => ({
            id: task.id,
            title: task.title,
            record: task,
            meta: `${task.assignedTo?.name || "-"} · ${tr(task.status || "-")}`,
          }))}
          onOpen={(row) =>
            openDetail({
              title: row.title,
              description: row.meta,
              record: row.record,
            })
          }
        />
      </section>

      {/* Live Activity Feed – superadmin only */}
      {hasRole("superadmin") && (
        <section>
          <LiveActivityFeed maxItems={30} pollIntervalMs={8000} />
        </section>
      )}

      <DetailDialog
        detail={detail}
        translate={tr}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      />
      <SupervisorDetailDialog
        tab={activeSupervisorTab}
        onClose={() => setActiveSupervisorTab(null)}
        translate={tr}
      />
    </div>
  );
}

function ActivityCard({
  title,
  rows,
  emptyLabel,
  icon: Icon,
  onOpen,
}: {
  title: string;
  rows: Array<{ id: string | number; title: string; meta: string; record?: Record<string, unknown> }>;
  emptyLabel: string;
  icon: LucideIcon;
  onOpen: (row: { id: string | number; title: string; meta: string; record?: Record<string, unknown> }) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState icon={Icon} label={emptyLabel} />
        ) : (
          <div className="space-y-3">
            {rows.map((row) => (
              <div
                key={row.id}
                role="button"
                tabIndex={0}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-md border border-border/60 px-3 py-2 transition hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => onOpen(row)}
                onKeyDown={(event) => {
                  if (!openKeys.includes(event.key)) return;
                  event.preventDefault();
                  onOpen(row);
                }}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{row.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{row.meta}</p>
                </div>
                <Badge variant="outline">#{row.id}</Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DetailDialog({
  detail,
  translate,
  onOpenChange,
}: {
  detail: DetailPayload | null;
  translate: (value: string) => string;
  onOpenChange: (open: boolean) => void;
}) {
  const rows = [
    ...(detail?.rows || []),
    ...recordToRows(detail?.record, translate),
  ];

  return (
    <Dialog open={Boolean(detail)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86vh] overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{detail?.title || translate("Details")}</DialogTitle>
          <DialogDescription>{detail?.description || translate("Details")}</DialogDescription>
        </DialogHeader>

        <div className="max-h-[62vh] overflow-y-auto rounded-md border border-border/60">
          {rows.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">
              {translate("No details available")}
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {rows.map((row, index) => (
                <div key={`${row.label}-${index}`} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr] sm:gap-4">
                  <div className="text-xs font-medium uppercase text-muted-foreground">{row.label}</div>
                  <div className="min-w-0 whitespace-pre-wrap break-words text-sm">{formatDetailValue(row.value, translate)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function recordToRows(record: Record<string, unknown> | undefined, translate: (value: string) => string): DetailRow[] {
  if (!record) return [];
  return Object.entries(record)
    .filter(([, value]) => value !== undefined && value !== null && value !== "")
    .map(([label, value]) => ({
      label: humanizeKey(label, translate),
      value,
    }));
}

function humanizeKey(key: string, translate: (value: string) => string) {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return translate(words.charAt(0).toUpperCase() + words.slice(1));
}

function formatDetailValue(value: unknown, translate: (value: string) => string): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return translate(value ? "Yes" : "No");
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string") return translate(value);
  if (Array.isArray(value)) return value.length ? value.map((item) => formatDetailValue(item, translate)).join("\n") : "-";

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const label =
      record.name ||
      record.title ||
      record.plateNumber ||
      record.email ||
      record.phone ||
      record.status ||
      record.approvalStatus;

    if (label) return formatDetailValue(label, translate);
    return JSON.stringify(value, null, 2);
  }

  return String(value);
}

function EmptyState({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground">
      <div className="grid h-10 w-10 place-items-center rounded-full bg-muted">
        <Icon className="h-5 w-5" />
      </div>
      {label}
    </div>
  );
}

function LeafletMap({
  lat,
  lng,
  markerTitle,
  markers = []
}: {
  lat?: number;
  lng?: number;
  markerTitle?: string;
  markers?: Array<{ lat: number; lng: number; title: string }>;
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const L = (window as any).L;
    if (L) {
      setLoaded(true);
      return;
    }

    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const scriptId = "leaflet-js";
    let script = document.getElementById(scriptId) as HTMLScriptElement;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      document.head.appendChild(script);
    }

    const onLoad = () => {
      const leaflet = (window as any).L;
      if (leaflet) {
        delete leaflet.Icon.Default.prototype._getIconUrl;
        leaflet.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        });
        if (active) setLoaded(true);
      }
    };

    script.addEventListener("load", onLoad);
    return () => {
      active = false;
      script.removeEventListener("load", onLoad);
    };
  }, []);

  useEffect(() => {
    if (!loaded || !mapContainerRef.current) return;
    const L = (window as any).L;
    if (!L) return;

    const defaultLat = lat || 30.04442;
    const defaultLng = lng || 31.23571;

    const map = L.map(mapContainerRef.current).setView([defaultLat, defaultLng], lat && lng ? 15 : 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    mapRef.current = map;

    const allMarkers: any[] = [];

    if (lat && lng) {
      const marker = L.marker([lat, lng]).addTo(map);
      if (markerTitle) {
        marker.bindPopup(`<strong>${markerTitle}</strong>`).openPopup();
      }
      allMarkers.push(marker);
    }

    markers.forEach(m => {
      const marker = L.marker([m.lat, m.lng]).addTo(map);
      marker.bindPopup(`<strong>${m.title}</strong>`);
      allMarkers.push(marker);
    });

    if (allMarkers.length > 1) {
      const group = L.featureGroup(allMarkers);
      map.fitBounds(group.getBounds().pad(0.1));
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [loaded, lat, lng, markers, markerTitle]);

  return (
    <div
      ref={mapContainerRef}
      className="h-[300px] w-full rounded-xl border border-slate-200 shadow-inner bg-slate-100"
      style={{ zIndex: 1 }}
    />
  );
}

import { Phone, Mail, Shield, Briefcase, Calendar, CheckCircle, RefreshCw } from "lucide-react";

function SupervisorDetailDialog({
  tab,
  onClose,
  translate
}: {
  tab: 'delegates' | 'tasks' | 'tracking' | 'supervisors' | null;
  onClose: () => void;
  translate: (value: string) => string;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  
  const [userDetail, setUserDetail] = useState<any>(null);
  const [userLoc, setUserLoc] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchTabContent = async () => {
    setLoading(true);
    setItems([]);
    setSelectedUserId(null);
    try {
      if (tab === 'delegates') {
        const res = await usersApi.list({ limit: 100 });
        const filtered = asArray(res).filter(u => {
          const r = String(u.roleDetails?.slug || u.roleDetails?.name || u.role || "").toLowerCase();
          return r === 'representative' || r === 'delegate' || r === 'rep';
        });
        setItems(filtered);
      } else if (tab === 'supervisors') {
        const res = await usersApi.list({ limit: 100 });
        const filtered = asArray(res).filter(u => {
          const r = String(u.roleDetails?.slug || u.roleDetails?.name || u.role || "").toLowerCase().replace(/[\s_-]/g, "");
          return r === 'supervisor';
        });
        setItems(filtered);
      } else if (tab === 'tasks') {
        const res = await tasksApi.list({ limit: 100 });
        setItems(asArray(res).filter(t => t.status === 'pending' || t.status === 'in_progress'));
      } else if (tab === 'tracking') {
        const res = (await trackingApi.latestDelegates()) as any;
        setItems(asArray(res?.locations || res));
      }
    } catch (err) {
      console.error("Error fetching tab content:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab) {
      fetchTabContent();
    }
  }, [tab]);

  useEffect(() => {
    if (!selectedUserId) {
      setUserDetail(null);
      setUserLoc(null);
      return;
    }

    const loadUserDetail = async () => {
      setLoadingDetail(true);
      try {
        const [uData, locResponse] = (await Promise.all([
          usersApi.get(selectedUserId),
          trackingApi.delegateLatest(selectedUserId).catch(() => null)
        ])) as [any, any];
        
        setUserDetail(uData?.user || uData);
        setUserLoc(locResponse?.location || locResponse?.data?.location || locResponse?.location || null);
      } catch (err) {
        console.error("Error loading user details/location:", err);
      } finally {
        setLoadingDetail(false);
      }
    };

    loadUserDetail();
  }, [selectedUserId]);

  const mapMarkers = useMemo(() => {
    if (tab !== 'tracking') return [];
    return items
      .filter(item => item?.location?.latitude && item?.location?.longitude)
      .map(item => ({
        lat: Number(item.location.latitude),
        lng: Number(item.location.longitude),
        title: item.delegate?.name || translate("Delegate")
      }));
  }, [items, tab, translate]);

  if (!tab) return null;

  return (
    <Dialog open={Boolean(tab)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] w-[95vw] overflow-y-auto sm:max-w-4xl">
        <DialogHeader className="border-b border-slate-100 pb-3 flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-bold">
            {tab === 'delegates' && translate("Field team")}
            {tab === 'supervisors' && translate("Supervisors List")}
            {tab === 'tasks' && translate("Active tasks")}
            {tab === 'tracking' && translate("Today's tracking")}
          </DialogTitle>
        </DialogHeader>

        <div className="py-2">
          {loading && (
            <div className="flex justify-center py-20">
              <RefreshCw className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          )}

          {!loading && (
            <>
              {(tab === 'delegates' || tab === 'supervisors') && (
                <div className="grid gap-4 md:grid-cols-[280px_1fr]">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 max-h-[500px] overflow-y-auto">
                    <h3 className="mb-2 px-2 text-xs font-semibold uppercase text-slate-500">
                      {tab === 'delegates' ? translate("Delegates") : translate("Supervisors")}
                    </h3>
                    {items.length === 0 && (
                      <p className="px-2 py-4 text-sm text-slate-500">{translate("No records found.")}</p>
                    )}
                    {items.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedUserId(u.id)}
                        className={`mb-1 flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-right text-sm transition ${
                          selectedUserId === u.id
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-800 hover:bg-slate-100 border border-slate-100 shadow-sm"
                        }`}
                      >
                        <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 font-bold text-slate-700">
                          {String(u.name || "?").slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1 text-start">
                          <p className="truncate font-semibold">{u.name}</p>
                          <p className={`truncate text-xs ${selectedUserId === u.id ? "text-slate-300" : "text-slate-500"}`}>
                            {u.phone || u.email || `#${u.id}`}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="min-h-[300px]">
                    {!selectedUserId && (
                      <div className="flex h-full flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-lg py-20 text-slate-400">
                        <UserIcon className="h-12 w-12 mb-2" />
                        <p className="text-sm font-medium text-center">
                          {tab === 'delegates'
                            ? translate("Select a delegate to view details and location")
                            : translate("Select a supervisor to view details and location")}
                        </p>
                      </div>
                    )}

                    {selectedUserId && loadingDetail && (
                      <div className="flex h-full items-center justify-center py-20">
                        <RefreshCw className="h-8 w-8 animate-spin text-slate-400" />
                      </div>
                    )}

                    {selectedUserId && !loadingDetail && userDetail && (
                      <div className="space-y-4">
                        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2 text-start">
                            <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                              <UserIcon className="h-4 w-4 text-slate-400" />
                              {userDetail.name}
                            </p>
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5 text-slate-400" />
                              {userDetail.email || "-"}
                            </p>
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              {userDetail.phone || "-"}
                            </p>
                          </div>
                          <div className="space-y-2 text-start">
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <Shield className="h-3.5 w-3.5 text-slate-400" />
                              <span className="font-semibold">{translate("Role")}:</span> {translate(userDetail.roleDetails?.name || userDetail.role || "-")}
                            </p>
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                              <span className="font-semibold">{translate("Branch")}:</span> {userDetail.directBranch?.name || "-"}
                            </p>
                            <p className="text-xs text-slate-600 flex items-center gap-2">
                              <CheckCircle className="h-3.5 w-3.5 text-slate-400" />
                              <span className="font-semibold">{translate("Status")}:</span> {translate(userDetail.status || "-")}
                            </p>
                            {userDetail.activeVehicle && (
                              <p className="text-xs text-slate-600 flex items-center gap-2">
                                <Car className="h-3.5 w-3.5 text-slate-400" />
                                <span className="font-semibold">{translate("Vehicle")}:</span> {userDetail.activeVehicle.brand} {userDetail.activeVehicle.model} ({userDetail.activeVehicle.plateNumber})
                              </p>
                            )}
                            {userDetail.supervisedBranches && userDetail.supervisedBranches.length > 0 && (
                              <p className="text-xs text-slate-600 flex items-start gap-2">
                                <Briefcase className="h-3.5 w-3.5 text-slate-400 mt-0.5" />
                                <span>
                                  <span className="font-semibold">{translate("Supervised Branches")}:</span>{" "}
                                  {userDetail.supervisedBranches.map((b: any) => b.name).join(", ")}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <h4 className="mb-2 text-sm font-bold text-slate-800 flex items-center gap-1.5 justify-start">
                            <MapPin className="h-4 w-4 text-blue-600" />
                            {translate("Current location")}
                          </h4>
                          {userLoc?.latitude && userLoc?.longitude ? (
                            <div className="space-y-2 text-start">
                              <LeafletMap
                                lat={Number(userLoc.latitude)}
                                lng={Number(userLoc.longitude)}
                                markerTitle={userDetail.name}
                              />
                              <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 flex items-start gap-2">
                                <MapPin className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                                <div>
                                  <p className="text-xs text-slate-500 font-semibold">{translate("Last ping received")}</p>
                                  <p className="text-xs text-slate-700 mt-0.5">{userLoc.recordedAt || userLoc.sentAt || "-"}</p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center bg-slate-50 rounded-lg py-16 border border-slate-200 text-slate-500 text-center">
                              <MapPin className="h-10 w-10 text-slate-300 mb-1" />
                              <p className="text-sm font-medium">
                                {tab === 'delegates'
                                  ? translate("No location signals received today for this delegate")
                                  : translate("No location signals available for this supervisor")}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'tasks' && (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[700px] text-right text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 text-start">ID</th>
                        <th className="px-4 py-3 text-start">{translate("Title")}</th>
                        <th className="px-4 py-3 text-start">{translate("Assigned to")}</th>
                        <th className="px-4 py-3 text-start">{translate("Priority")}</th>
                        <th className="px-4 py-3 text-start">{translate("Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((task) => (
                        <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-700 text-start">#{task.id}</td>
                          <td className="px-4 py-3 font-medium text-slate-900 text-start">{task.title}</td>
                          <td className="px-4 py-3 text-slate-600 text-start">{task.assignedTo?.name || "-"}</td>
                          <td className="px-4 py-3 text-start">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              task.priority === 'high' ? 'bg-red-50 text-red-700 border border-red-200' :
                              task.priority === 'medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              'bg-slate-50 text-slate-700 border border-slate-200'
                            }`}>
                              {translate(task.priority)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-start">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              task.status === 'in_progress' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {translate(task.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {items.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                            {translate("No active tasks found.")}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {tab === 'tracking' && (
                <div className="space-y-4">
                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-100 text-xs text-slate-600 flex items-center gap-2 justify-start">
                    <MapPin className="h-4 w-4 text-emerald-500" />
                    <span>{translate("Showing live locations of all active field representatives on the map.")}</span>
                  </div>
                  
                  {items.some(i => i.location?.latitude && i.location?.longitude) ? (
                    <LeafletMap markers={mapMarkers} />
                  ) : (
                    <div className="flex flex-col items-center justify-center bg-slate-50 rounded-lg py-24 border border-slate-200 text-slate-500 text-center">
                      <MapPin className="h-12 w-12 text-slate-300 mb-2" />
                      <p className="text-sm font-medium">{translate("No active locations to display on map right now.")}</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
