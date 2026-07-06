import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError, permissionsApi, rolesApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { asArray } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { permissionTranslations, moduleTranslations } from "@/lib/permissions-translator";

const listQuery = { limit: 100, sort: "module,key" };

const groupPermissions = (permissions: any[]) =>
  permissions.reduce((groups, permission) => {
    const moduleName = permission.module || "other";
    groups[moduleName] ||= [];
    groups[moduleName].push(permission);
    return groups;
  }, {} as Record<string, any[]>);

export function RolePermissionsEditor() {
  const { locale } = useI18n();
  const { hasPermission } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canSavePermissions = hasPermission("permissions.manage");

  const loadBaseData = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const [roleData, permissionData] = await Promise.all([rolesApi.list({ limit: 100, sort: "id" }), permissionsApi.list(listQuery)]);
      const loadedRoles = asArray(roleData);
      setRoles(loadedRoles);
      setPermissions(asArray(permissionData));
      setSelectedRoleId((current) => current || (loadedRoles[0]?.id ? String(loadedRoles[0].id) : ""));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load roles and permissions");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadRolePermissions = useCallback(async (roleId: string) => {
    if (!roleId) {
      setSelectedIds(new Set());
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const rolePermissionData = await rolesApi.permissions(roleId);
      const currentPermissions = asArray((rolePermissionData as any).permissions || rolePermissionData);
      setSelectedIds(new Set(currentPermissions.map((permission) => Number(permission.id))));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load role permissions");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    void loadRolePermissions(selectedRoleId);
  }, [loadRolePermissions, selectedRoleId]);

  const groupedPermissions = useMemo(() => groupPermissions(permissions), [permissions]);
  const selectedRole = roles.find((role) => String(role.id) === String(selectedRoleId));

  const togglePermission = (permissionId: number) => {
    const next = new Set(selectedIds);
    if (next.has(permissionId)) next.delete(permissionId);
    else next.add(permissionId);
    setSelectedIds(next);
  };

  const setModulePermissions = (modulePermissions: any[], checked: boolean) => {
    const next = new Set(selectedIds);
    modulePermissions.forEach((permission) => {
      const permissionId = Number(permission.id);
      if (checked) next.add(permissionId);
      else next.delete(permissionId);
    });
    setSelectedIds(next);
  };

  const save = async () => {
    if (!selectedRoleId) return;
    setIsSaving(true);
    setError("");
    setMessage("");
    try {
      await rolesApi.updatePermissions(selectedRoleId, [...selectedIds]);
      setMessage("Role permissions saved.");
      await loadRolePermissions(selectedRoleId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save role permissions");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {locale === 'ar' ? 'صلاحيات الدور الوظيفي' : 'Role Permissions'}
          </h2>
          <p className="text-sm text-slate-600">
            {locale === 'ar' ? 'اختر دوراً وظيفياً لتعديل الصلاحيات الممنوحة له وتخصيصها حسب الأقسام.' : 'Choose a role, then grant or remove permissions grouped by module.'}
          </p>
        </div>
        <Button type="button" onClick={save} disabled={!selectedRoleId || isSaving || !canSavePermissions}>
          {isSaving ? (locale === 'ar' ? 'جاري الحفظ...' : 'Saving...') : (locale === 'ar' ? 'حفظ الصلاحيات' : 'Save')}
        </Button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[320px_1fr]">
        <div>
          <Label className="mb-1 block text-slate-700">{locale === 'ar' ? 'الدور الوظيفي' : 'Role'}</Label>
          <select
            value={selectedRoleId}
            onChange={(event) => setSelectedRoleId(event.target.value)}
            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
          >
            <option value="">{locale === 'ar' ? 'اختر دوراً' : 'Select role'}</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name || role.slug || `#${role.id}`}
              </option>
            ))}
          </select>
        </div>
        <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          {selectedRole ? (
            <>
              <span className="font-medium text-slate-900">{selectedRole.name}</span>
              <span className="mx-2 text-slate-300">|</span>
              <span>{selectedIds.size} {locale === 'ar' ? 'صلاحيات محددة' : 'permissions selected'}</span>
            </>
          ) : (
            locale === 'ar' ? 'اختر دوراً وظيفياً لتعديل صلاحياته.' : 'Select a role to edit its permissions.'
          )}
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
      {isLoading && <p className="mt-4 text-sm text-slate-500">{locale === 'ar' ? 'جاري تحميل الصلاحيات...' : 'Loading permissions...'}</p>}

      <div className="mt-4 space-y-4">
        {Object.entries(groupedPermissions).map(([moduleName, modulePermissions]) => {
          const modLabel = locale === 'ar' ? (moduleTranslations[moduleName] || moduleName) : moduleName;
          return (
            <div key={moduleName} className="rounded-lg border border-slate-200 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold capitalize text-slate-900">{modLabel}</h3>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setModulePermissions(modulePermissions as any[], true)}>
                    {locale === 'ar' ? 'تحديد القسم بالكامل' : 'Select module'}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setModulePermissions(modulePermissions as any[], false)}>
                    {locale === 'ar' ? 'إلغاء تحديد القسم' : 'Clear module'}
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {(modulePermissions as any[]).map((permission: any) => {
                  const trans = permissionTranslations[permission.key];
                  const keyLabel = locale === 'ar' ? (trans?.label || permission.key) : permission.key;
                  const descLabel = locale === 'ar' ? (trans?.desc || permission.description) : permission.description;

                  return (
                    <label key={permission.id} className="flex min-h-20 cursor-pointer items-start gap-2 rounded-lg border border-slate-100 p-3 text-sm">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(Number(permission.id))}
                        onChange={() => togglePermission(Number(permission.id))}
                        className="mt-1"
                      />
                      <span className="min-w-0">
                        <span className="block break-words font-mono text-xs font-semibold text-slate-900">{keyLabel}</span>
                        <span className="mt-1 block text-xs text-slate-500">{descLabel}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
