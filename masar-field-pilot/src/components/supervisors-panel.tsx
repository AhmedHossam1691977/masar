import { FormEvent, useEffect, useState } from "react";
import { ApiError, branchesApi, usersApi } from "@/lib/api";
import { asArray } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BranchLookupInput } from "@/components/lookup-inputs";
import { useI18n } from "@/lib/i18n";
import { isSupervisorRole } from "@/lib/user-roles";
import {
  RefreshCw,
  UserMinus,
  Plus,
  UserCog,
  Briefcase,
  Mail,
  Phone,
  Search,
} from "lucide-react";

type BranchRow = {
  id: number;
  name?: string;
  code?: string;
  status?: string;
  city?: string;
};

const normalizeSupervisorBranches = (payload: any): BranchRow[] => {
  const items = payload?.data?.branches ?? asArray(payload);
  return items.filter((branch: any) => branch?.id);
};

export function SupervisorsPanel() {
  const { locale } = useI18n();
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [mappedBranches, setMappedBranches] = useState<BranchRow[]>([]);
  const [newBranchId, setNewBranchId] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadList = async () => {
    setError("");
    setMessage("");
    setLoadingList(true);
    try {
      const res = await usersApi.list({ limit: 100 });
      const usersList = asArray(res);
      setSupervisors(usersList.filter(isSupervisorRole));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load supervisors");
    } finally {
      setLoadingList(false);
    }
  };

  const loadBranches = async (supervisorId: number) => {
    const branchesRes = await usersApi.supervisedBranches(supervisorId);
    setMappedBranches(normalizeSupervisorBranches(branchesRes));
  };

  useEffect(() => {
    loadList();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setMappedBranches([]);
      return;
    }

    const loadDetail = async () => {
      setLoadingDetail(true);
      setError("");
      try {
        const userData = (await usersApi.get(selectedId)) as any;
        setDetail(userData?.user || userData);
        await loadBranches(selectedId);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to load supervisor details");
      } finally {
        setLoadingDetail(false);
      }
    };

    loadDetail();
  }, [selectedId]);

  const assignBranch = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !newBranchId) return;
    setError("");
    setMessage("");
    try {
      await branchesApi.addSupervisor(Number(newBranchId), selectedId);
      setNewBranchId("");
      setMessage(locale === "ar" ? "تم ربط المشرف بالفرع بنجاح." : "Supervisor assigned to branch successfully.");
      const userData = (await usersApi.get(selectedId)) as any;
      setDetail(userData?.user || userData);
      await loadBranches(selectedId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to assign branch");
    }
  };

  const removeBranch = async (branchId: number) => {
    if (!confirm(locale === "ar" ? "هل أنت متأكد من إلغاء ربط هذا الفرع؟" : "Are you sure you want to remove this branch link?")) return;
    if (!selectedId) return;
    setError("");
    setMessage("");
    try {
      await branchesApi.removeSupervisor(branchId, selectedId);
      setMessage(locale === "ar" ? "تم إلغاء ربط الفرع بنجاح." : "Branch link removed successfully.");
      const userData = (await usersApi.get(selectedId)) as any;
      setDetail(userData?.user || userData);
      await loadBranches(selectedId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove branch link");
    }
  };

  const filtered = supervisors.filter(
    (s) =>
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      s.phone?.includes(search) ||
      s.email?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {locale === "ar" ? "إدارة المشرفين" : "Supervisors Management"}
          </h1>
          <p className="text-sm text-slate-600">
            {locale === "ar"
              ? "عرض وإدارة المشرفين والفروع المرتبطة بكل مشرف."
              : "View supervisors and manage their assigned branches."}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={loadList}>
          {locale === "ar" ? "تحديث" : "Refresh"}
        </Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-6 md:grid-cols-[300px_1fr]">
        <div className="flex max-h-[600px] flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="h-9 pl-9"
              placeholder={locale === "ar" ? "بحث باسم المشرف..." : "Search supervisor..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {loadingList && (
              <div className="flex justify-center py-10">
                <RefreshCw className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            )}
            {!loadingList && filtered.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">
                {locale === "ar" ? "لم يتم العثور على مشرفين." : "No supervisors found."}
              </p>
            )}
            {filtered.map((sup) => (
              <button
                key={sup.id}
                type="button"
                onClick={() => setSelectedId(sup.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition ${
                  selectedId === sup.id
                    ? "bg-slate-900 text-white"
                    : "border border-slate-100 bg-slate-50 text-slate-800 shadow-sm hover:bg-slate-100"
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  {String(sup.name || "?").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{sup.name}</p>
                  <p className={`truncate text-xs ${selectedId === sup.id ? "text-slate-300" : "text-slate-500"}`}>
                    {sup.phone || sup.email || `#${sup.id}`}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-[400px]">
          {!selectedId && (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white py-24 text-slate-400">
              <UserCog className="mb-2 h-16 w-16 text-slate-300" />
              <p className="text-sm font-medium">
                {locale === "ar"
                  ? "يرجى اختيار مشرف لعرض وإدارة الفروع المرتبطة به."
                  : "Select a supervisor to view and manage assigned branches."}
              </p>
            </div>
          )}

          {selectedId && loadingDetail && (
            <div className="flex h-full items-center justify-center rounded-xl border border-slate-200 bg-white py-24">
              <RefreshCw className="h-8 w-8 animate-spin text-slate-400" />
            </div>
          )}

          {selectedId && !loadingDetail && detail && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 border-b border-slate-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-800">
                    {locale === "ar" ? "ملف المشرف الشخصي" : "Supervisor Profile"}
                  </h2>
                </div>
                <div className="grid gap-4 text-start sm:grid-cols-2">
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <UserCog className="h-4 w-4 text-indigo-600" />
                      {detail.name}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-slate-600">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {detail.email || "-"}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {detail.phone || "-"}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="flex items-center gap-2 text-xs text-slate-600">
                      <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-semibold">{locale === "ar" ? "الفرع المباشر:" : "Direct Branch:"}</span>{" "}
                      {detail.directBranch?.name || "-"}
                    </p>
                    {detail.supervisedBranches && detail.supervisedBranches.length > 0 && (
                      <p className="flex items-start gap-2 text-xs text-slate-600">
                        <Briefcase className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
                        <span>
                          <span className="font-semibold">
                            {locale === "ar" ? "الفروع الخاضعة للإشراف:" : "Supervised Branches:"}
                          </span>{" "}
                          {detail.supervisedBranches.map((b: any) => b.name).join(", ")}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <form onSubmit={assignBranch} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-800">
                    {locale === "ar" ? "ربط فرع جديد بالمشرف" : "Assign Branch to Supervisor"}
                  </h3>
                </div>
                <div className="flex max-w-xl flex-wrap items-end gap-3">
                  <div className="min-w-[240px] flex-1">
                    <Label className="mb-1 block text-xs font-semibold text-slate-500">
                      {locale === "ar" ? "اختر الفرع" : "Select Branch"}
                    </Label>
                    <BranchLookupInput
                      value={newBranchId}
                      onChange={(val) => setNewBranchId(String(val))}
                      placeholder={locale === "ar" ? "بحث عن فرع..." : "Search branches..."}
                    />
                  </div>
                  <Button className="h-9 gap-1.5" disabled={!newBranchId}>
                    <Plus className="h-4 w-4" />
                    {locale === "ar" ? "إضافة ارتباط" : "Assign Branch"}
                  </Button>
                </div>
              </form>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="font-semibold text-slate-800">
                    {locale === "ar" ? "الفروع المرتبطة بالمشرف" : "Branches Assigned to Supervisor"}
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">{locale === "ar" ? "المعرف" : "ID"}</th>
                        <th className="px-4 py-3">{locale === "ar" ? "اسم الفرع" : "Branch Name"}</th>
                        <th className="px-4 py-3">{locale === "ar" ? "الكود" : "Code"}</th>
                        <th className="px-4 py-3">{locale === "ar" ? "الحالة" : "Status"}</th>
                        <th className="px-4 py-3">{locale === "ar" ? "الإجراءات" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {mappedBranches.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                            {locale === "ar"
                              ? "لا يوجد فروع مرتبطة بهذا المشرف حالياً."
                              : "No branches currently assigned to this supervisor."}
                          </td>
                        </tr>
                      )}
                      {mappedBranches.map((branch) => (
                        <tr key={branch.id}>
                          <td className="px-4 py-3 text-slate-700">{branch.id}</td>
                          <td className="px-4 py-3 font-medium text-slate-900">{branch.name || "-"}</td>
                          <td className="px-4 py-3 text-slate-700">{branch.code || "-"}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              {branch.status || (locale === "ar" ? "نشط" : "Active")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => removeBranch(branch.id)}
                              className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              {locale === "ar" ? "إلغاء الربط" : "Unlink"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
