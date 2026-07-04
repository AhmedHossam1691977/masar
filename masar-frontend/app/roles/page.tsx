'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ApiError, permissionsApi, rolesApi } from '@/lib/api';
import { asArray, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const blankRole = {
  name: '',
  slug: '',
  description: '',
  isActive: true,
};

export default function RolesPage() {
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [roleForm, setRoleForm] = useState(blankRole);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [roleData, permissionData] = await Promise.all([
        rolesApi.list(),
        permissionsApi.list(),
      ]);
      setRoles(asArray(roleData));
      setPermissions(asArray(permissionData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (role: any) => {
    setEditing(role);
    setRoleForm({
      name: role.name || '',
      slug: role.slug || '',
      description: role.description || '',
      isActive: Boolean(role.isActive),
    });
  };

  const saveRole = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editing) {
        await rolesApi.update(editing.id, {
          name: roleForm.name,
          description: roleForm.description || null,
          isActive: roleForm.isActive,
        });
        setMessage('Role updated.');
      } else {
        await rolesApi.create({
          name: roleForm.name,
          slug: roleForm.slug,
          description: roleForm.description || null,
        });
        setMessage('Role created.');
      }
      setEditing(null);
      setRoleForm(blankRole);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const removeRole = async (role: any) => {
    if (!confirm(`Delete role ${role.name}?`)) return;
    setError('');
    setMessage('');
    try {
      await rolesApi.delete(role.id);
      setMessage('Role deleted.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Roles & Permissions</h1>
          <p className="text-sm text-slate-600">Manage roles and view all permission keys.</p>
        </div>
        <Button type="button" variant="outline" onClick={load}>Refresh</Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <form onSubmit={saveRole} className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-4 font-semibold text-slate-900">{editing ? `Edit role #${editing.id}` : 'Create role'}</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="mb-1 block text-slate-700">Name</Label>
            <Input value={roleForm.name} onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Slug</Label>
            <Input value={roleForm.slug} disabled={Boolean(editing)} onChange={(event) => setRoleForm({ ...roleForm, slug: event.target.value })} />
          </div>
          <div className="md:col-span-2">
            <Label className="mb-1 block text-slate-700">Description</Label>
            <Input value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} />
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={roleForm.isActive}
                onChange={(event) => setRoleForm({ ...roleForm, isActive: event.target.checked })}
              />
              Active
            </label>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          <Button>{editing ? 'Update role' : 'Create role'}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setRoleForm(blankRole); }}>Cancel edit</Button>}
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Roles</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">System</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={6} className="px-4 py-6 text-slate-500">Loading...</td></tr>}
              {!isLoading && roles.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-slate-500">No roles found.</td></tr>}
              {roles.map((role) => (
                <tr key={role.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(role, 'id')}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{valueAt(role, 'name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(role, 'slug')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(role, 'isSystem')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(role, 'isActive')}</td>
                  <td className="space-x-2 px-4 py-3">
                    <Link href={`/roles/${role.id}`} className="text-sm font-medium text-slate-900 underline">Permissions</Link>
                    <button className="text-sm font-medium text-blue-700" onClick={() => startEdit(role)}>Edit</button>
                    <button className="text-sm font-medium text-red-700 disabled:text-slate-400" disabled={role.isSystem} onClick={() => removeRole(role)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Permissions</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Module</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {permissions.map((permission) => (
                <tr key={permission.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'id')}</td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{valueAt(permission, 'key')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'module')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'description')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'isActive')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
