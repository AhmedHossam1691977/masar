import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Car,
  CheckSquare,
  ChevronDown,
  Clock,
  Edit,
  Fuel,
  GitBranch,
  Key,
  LogIn,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Truck,
  User,
  UserCog,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auditApi } from "@/lib/api";
import { asArray } from "@/components/module-page";

/* ────── action → icon / color mapping ────── */
const ACTION_ICONS: Record<string, { icon: LucideIcon; bg: string; text: string }> = {
  create: { icon: Plus, bg: "bg-emerald-100", text: "text-emerald-700" },
  created: { icon: Plus, bg: "bg-emerald-100", text: "text-emerald-700" },
  update: { icon: Edit, bg: "bg-blue-100", text: "text-blue-700" },
  updated: { icon: Edit, bg: "bg-blue-100", text: "text-blue-700" },
  delete: { icon: Trash2, bg: "bg-red-100", text: "text-red-700" },
  deleted: { icon: Trash2, bg: "bg-red-100", text: "text-red-700" },
  assign: { icon: UserCog, bg: "bg-violet-100", text: "text-violet-700" },
  assigned: { icon: UserCog, bg: "bg-violet-100", text: "text-violet-700" },
  handover: { icon: Truck, bg: "bg-amber-100", text: "text-amber-700" },
  login: { icon: LogIn, bg: "bg-sky-100", text: "text-sky-700" },
  logout: { icon: LogIn, bg: "bg-slate-100", text: "text-slate-600" },
  approve: { icon: CheckSquare, bg: "bg-green-100", text: "text-green-700" },
  approved: { icon: CheckSquare, bg: "bg-green-100", text: "text-green-700" },
  reject: { icon: Shield, bg: "bg-rose-100", text: "text-rose-700" },
  rejected: { icon: Shield, bg: "bg-rose-100", text: "text-rose-700" },
  route_started: { icon: MapPin, bg: "bg-teal-100", text: "text-teal-700" },
  route_ended: { icon: MapPin, bg: "bg-teal-100", text: "text-teal-700" },
  route_points_appended: { icon: MapPin, bg: "bg-teal-100", text: "text-teal-700" },
  status_update: { icon: Activity, bg: "bg-orange-100", text: "text-orange-700" },
};

const MODULE_ICONS: Record<string, LucideIcon> = {
  user: Users,
  users: Users,
  vehicle: Car,
  vehicles: Car,
  task: CheckSquare,
  tasks: CheckSquare,
  fuel: Fuel,
  fuel_log: Fuel,
  asset: Package,
  assets: Package,
  branch: GitBranch,
  branches: GitBranch,
  tracking: MapPin,
  chat: MessageSquare,
  role: Shield,
  roles: Shield,
  permission: Key,
  permissions: Key,
  custody: Truck,
  order: Package,
  orders: Package,
};

const ACTION_LABELS_AR: Record<string, string> = {
  create: "إنشاء",
  created: "إنشاء",
  update: "تحديث",
  updated: "تحديث",
  delete: "حذف",
  deleted: "حذف",
  assign: "تعيين",
  assigned: "تعيين",
  handover: "تسليم مركبة",
  login: "تسجيل دخول",
  logout: "تسجيل خروج",
  approve: "موافقة",
  approved: "موافقة",
  reject: "رفض",
  rejected: "رفض",
  route_started: "بدء مسار",
  route_ended: "إنهاء مسار",
  route_points_appended: "تحديث مسار",
  status_update: "تغيير حالة",
  status_log: "سجل حالة",
  check: "فحص",
  checked: "فحص",
  cancel: "إلغاء",
  cancelled: "إلغاء",
  replace: "استبدال",
  replaced: "استبدال",
  task_comment_updated: "تعديل تعليق",
  task_comment_deleted: "حذف تعليق",
};

const MODULE_LABELS_AR: Record<string, string> = {
  user: "مستخدم",
  users: "مستخدمين",
  vehicle: "مركبة",
  vehicles: "مركبات",
  task: "مهمة",
  tasks: "مهام",
  fuel: "وقود",
  fuel_log: "سجل وقود",
  asset: "أصل",
  assets: "أصول",
  branch: "فرع",
  branches: "فروع",
  tracking: "تتبع",
  chat: "محادثة",
  role: "دور",
  roles: "أدوار",
  permission: "صلاحية",
  permissions: "صلاحيات",
  custody: "عهدة",
  order: "طلب",
  orders: "طلبات",
  supervisor_delegates: "مشرفين-مناديب",
  notification: "إشعار",
  notifications: "إشعارات",
};

/* ────── helpers ────── */
function relativeTime(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const diffSec = Math.max(0, Math.floor((now - then) / 1000));
  if (diffSec < 10) return "الآن";
  if (diffSec < 60) return `منذ ${diffSec} ث`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} يوم`;
}

function getActionStyle(action: string) {
  const lower = String(action || "").toLowerCase();
  return ACTION_ICONS[lower] || { icon: Activity, bg: "bg-slate-100", text: "text-slate-600" };
}

function getModuleIcon(module: string): LucideIcon {
  const lower = String(module || "").toLowerCase();
  return MODULE_ICONS[lower] || Activity;
}

function getActionLabel(action: string): string {
  const lower = String(action || "").toLowerCase();
  return ACTION_LABELS_AR[lower] || action;
}

function getModuleLabel(module: string): string {
  const lower = String(module || "").toLowerCase();
  return MODULE_LABELS_AR[lower] || module;
}

function summarizeLog(log: any): string {
  const actionLabel = getActionLabel(log.action);
  const moduleLabel = getModuleLabel(log.module || log.entityType || log.targetType || "");
  const user = log.user?.name || log.actor?.name || "مجهول";
  const targetId = log.targetId || log.entityId || "";
  let summary = `${user} قام بـ ${actionLabel}`;
  if (moduleLabel) summary += ` في ${moduleLabel}`;
  if (targetId) summary += ` #${targetId}`;
  return summary;
}

/* ────── main component ────── */
interface LiveActivityFeedProps {
  maxItems?: number;
  pollIntervalMs?: number;
}

export function LiveActivityFeed({ maxItems = 30, pollIntervalMs = 8000 }: LiveActivityFeedProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const prevTopIdRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchLogs = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const response = (await auditApi.logs({
        logType: "activity",
        limit: maxItems,
        sort: "-createdAt",
      })) as any;
      const logsArray = asArray(response?.logs || response);
      setLogs(logsArray);

      if (prevTopIdRef.current !== null && logsArray.length > 0) {
        const topId = logsArray[0]?.id;
        if (topId && topId !== prevTopIdRef.current) {
          const newEntries = logsArray.findIndex((l: any) => l.id === prevTopIdRef.current);
          if (newEntries > 0) {
            setNewCount((prev) => prev + newEntries);
          }
        }
      }
      if (logsArray.length > 0) {
        prevTopIdRef.current = logsArray[0]?.id;
      }
    } catch {
      // Silent fail on poll
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [maxItems]);

  useEffect(() => {
    void fetchLogs();
    const interval = setInterval(() => void fetchLogs(true), pollIntervalMs);
    return () => clearInterval(interval);
  }, [fetchLogs, pollIntervalMs]);

  const visibleLogs = expanded ? logs : logs.slice(0, 10);

  return (
    <Card className="relative overflow-hidden border-slate-200/80">
      {/* Header glow accent */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-violet-500 to-emerald-500" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">سجل الأحداث المباشر</CardTitle>
            <p className="text-[11px] text-muted-foreground">كل الأنشطة والتغييرات في النظام</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {newCount > 0 && (
            <Badge
              variant="destructive"
              className="animate-pulse cursor-pointer px-2 py-0.5 text-[10px]"
              onClick={() => {
                setNewCount(0);
                containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              {newCount} جديد ↑
            </Badge>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => {
              setNewCount(0);
              void fetchLogs();
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          <div className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            <span className="text-[10px] font-medium text-emerald-700">مباشر</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {isLoading && logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <RefreshCw className="mb-2 h-6 w-6 animate-spin" />
            <span className="text-sm">جاري التحميل...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Activity className="mb-2 h-8 w-8 opacity-40" />
            <span className="text-sm">لا توجد أنشطة حتى الآن</span>
          </div>
        ) : (
          <>
            <div
              ref={containerRef}
              className="relative max-h-[520px] space-y-1 overflow-y-auto scrollbar-thin"
            >
              {/* Timeline line */}
              <div className="absolute bottom-0 right-[19px] top-0 w-px bg-gradient-to-b from-blue-200 via-violet-200 to-transparent" />

              {visibleLogs.map((log, idx) => {
                const style = getActionStyle(log.action);
                const ActionIcon = style.icon;
                const ModuleIcon = getModuleIcon(log.module || log.entityType || log.targetType || "");
                const isNew = idx < newCount;

                return (
                  <div
                    key={log.id || idx}
                    className={`group relative flex items-start gap-3 rounded-lg px-2 py-2.5 transition-all duration-300 hover:bg-slate-50/80 ${
                      isNew ? "animate-slideIn bg-blue-50/60" : ""
                    }`}
                  >
                    {/* Timeline dot */}
                    <div className={`relative z-10 mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${style.bg} ring-2 ring-white shadow-sm transition-transform group-hover:scale-110`}>
                      <ActionIcon className={`h-3.5 w-3.5 ${style.text}`} />
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-snug text-slate-800">
                          {summarizeLog(log)}
                        </p>
                        <div className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {relativeTime(log.createdAt)}
                        </div>
                      </div>

                      {/* Tags row */}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="h-5 gap-1 px-1.5 py-0 text-[10px]">
                          <ModuleIcon className="h-2.5 w-2.5" />
                          {getModuleLabel(log.module || log.entityType || log.targetType || "")}
                        </Badge>
                        <Badge
                          className={`h-5 border-0 px-1.5 py-0 text-[10px] ${style.bg} ${style.text}`}
                        >
                          {getActionLabel(log.action)}
                        </Badge>
                        {log.user?.name && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <User className="h-2.5 w-2.5" />
                            {log.user.name}
                          </span>
                        )}
                        {log.actor?.name && !log.user?.name && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <User className="h-2.5 w-2.5" />
                            {log.actor.name}
                          </span>
                        )}
                        {log.ipAddress && (
                          <span className="text-[9px] text-muted-foreground/70">
                            {log.ipAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Show more / less */}
            {logs.length > 10 && (
              <div className="mt-3 flex justify-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => setExpanded(!expanded)}
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  {expanded ? "عرض أقل" : `عرض الكل (${logs.length})`}
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>

      {/* Keyframe for new-item slide-in */}
      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(12px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slideIn { animation: slideIn 0.4s ease-out; }
      `}</style>
    </Card>
  );
}
