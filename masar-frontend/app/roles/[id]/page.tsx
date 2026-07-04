'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { ApiError, permissionsApi, rolesApi } from '@/lib/api';
import { asArray, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';

export default function RoleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [role, setRole] = useState<any>(null);
  const [allPermissions, setAllPermissions] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [roleData, permissionData] = await Promise.all([
        rolesApi.get(id),
        permissionsApi.list(),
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
          <Link href="/roles" className="text-sm text-slate-600 underline">Back to roles</Link>
        </div>
        <Button onClick={savePermissions} disabled={isSaving}>{isSaving ? 'Saving...' : 'Save permissions'}</Button>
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
        {Object.entries(groupedPermissions).map(([moduleName, permissions]) => (
          <div key={moduleName} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold capitalize text-slate-900">{moduleName}</h2>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedIds(new Set([...selectedIds, ...permissions.map((permission) => Number(permission.id))]))}
                >
                  Select module
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const next = new Set(selectedIds);
                    permissions.forEach((permission) => next.delete(Number(permission.id)));
                    setSelectedIds(next);
                  }}
                >
                  Clear module
                </Button>
              </div>
            </div>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {permissions.map((permission) => (
                <label key={permission.id} className="flex items-start gap-2 rounded-lg border border-slate-100 p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(Number(permission.id))}
                    onChange={() => togglePermission(Number(permission.id))}
                    className="mt-1"
                  />
                  <span>
                    <span className="block font-mono text-xs font-semibold text-slate-900">{permission.key || permission.name}</span>
                    <span className="block text-xs text-slate-500">{permission.description || '-'}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
