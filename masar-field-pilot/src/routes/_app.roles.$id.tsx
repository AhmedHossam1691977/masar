import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ApiError, permissionsApi, rolesApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { permissionTranslations, moduleTranslations } from "@/lib/permissions-translator";

export const Route = createFileRoute("/_app/roles/$id")({
  component: RoleDetailPage,
});

function RoleDetailPage() {
  const { id } = Route.useParams();
  const { locale } = useI18n();
  const { hasPermission } = useAuth();
  const [role, setRole] = useState<any>(null);
  const [allPermissions, setAllPermissions] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const canSavePermissions = hasPermission("permissions.manage");

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [roleData, permissionData] = await Promise.all([
        rolesApi.permissions(id),
        permissionsApi.list({ limit: 100, sort: "module,key" }),
      ]);
      const currentRole = (roleData as any).role || roleData;
      const currentPermissions = asArray((roleData as any).permissions || currentRole.permissions || []);
      setRole(currentRole);
      setAllPermissions(asArray(permissionData));
      setSelectedIds(new Set(currentPermissions.map((permission) => Number(permission.id))));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load role');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const groupedPermissions = useMemo(() => {
    return allPermissions.reduce((groups, permission) => {
      const moduleName = permission.module || 'other';
      groups[moduleName] ||= [];
      groups[moduleName].push(permission);
      return groups;
    }, {} as Record<string, any[]>);
  }, [allPermissions]);

  const togglePermission = (permissionId: number) => {
    const next = new Set(selectedIds);
    if (next.has(permissionId)) {
      next.delete(permissionId);
    } else {
      next.add(permissionId);
    }
    setSelectedIds(next);
  };

  const savePermissions = async () => {
    setIsSaving(true);
    setError('');
    setMessage('');
    try {
      await rolesApi.updatePermissions(id, [...selectedIds]);
      setMessage('Role permissions updated.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update permissions');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <p className="text-slate-600">Loading...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Role #{id}</h1>
          <Link to="/roles" className="text-sm text-slate-600 underline">Back to roles</Link>
        </div>
        <Button onClick={savePermissions} disabled={isSaving || !canSavePermissions}>{isSaving ? 'Saving...' : 'Save permissions'}</Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-4">
        {[
          ['id', 'ID'],
          ['name', 'Name'],
          ['slug', 'Slug'],
          ['description', 'Description'],
          ['isSystem', 'System'],
          ['isActive', 'Active'],
        ].map(([key, label]) => (
          <div key={key}>
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{valueAt(role, key)}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {Object.entries(groupedPermissions).map(([moduleName, permissions]) => {
          const modLabel = locale === 'ar' ? (moduleTranslations[moduleName] || moduleName) : moduleName;
          return (
            <div key={moduleName} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold capitalize text-slate-900">{modLabel}</h2>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedIds(new Set([...selectedIds, ...(permissions as any[]).map((permission: any) => Number(permission.id))]))}
                  >
                    {locale === 'ar' ? 'تحديد القسم بالكامل' : 'Select module'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const next = new Set(selectedIds);
                      (permissions as any[]).forEach((permission: any) => next.delete(Number(permission.id)));
                      setSelectedIds(next);
                    }}
                  >
                    {locale === 'ar' ? 'إلغاء تحديد القسم' : 'Clear module'}
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {(permissions as any[]).map((permission: any) => {
                  const trans = permissionTranslations[permission.key];
                  const keyLabel = locale === 'ar' ? (trans?.label || permission.key) : permission.key;
                  const descLabel = locale === 'ar' ? (trans?.desc || permission.description) : permission.description;

                  return (
                    <label key={permission.id} className="flex items-start gap-2 rounded-lg border border-slate-100 p-3 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(Number(permission.id))}
                        onChange={() => togglePermission(Number(permission.id))}
                        className="mt-1"
                      />
                      <span>
                        <span className="block font-mono text-xs font-semibold text-slate-900">{keyLabel}</span>
                        <span className="block text-xs text-slate-500">{descLabel}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
