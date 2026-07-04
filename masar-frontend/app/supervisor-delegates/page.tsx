'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ApiError, supervisorDelegatesApi } from '@/lib/api';
import { asArray, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function SupervisorDelegatesPage() {
  const [mappings, setMappings] = useState<any[]>([]);
  const [filters, setFilters] = useState({ supervisorId: '', delegateId: '', isActive: '' });
  const [form, setForm] = useState({ supervisorId: '', delegateId: '' });
  const [editing, setEditing] = useState<any | null>(null);
  const [editIsActive, setEditIsActive] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setMappings(asArray(await supervisorDelegatesApi.list(filters)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load mappings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await supervisorDelegatesApi.create({
        supervisorId: Number(form.supervisorId),
        delegateId: Number(form.delegateId),
      });
      setForm({ supervisorId: '', delegateId: '' });
      setMessage('Mapping created.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Create failed');
    }
  };

  const update = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setError('');
    setMessage('');
    try {
      await supervisorDelegatesApi.update(editing.id, { isActive: editIsActive });
      setEditing(null);
      setMessage('Mapping updated.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Update failed');
    }
  };

  const remove = async (mapping: any) => {
    if (!confirm(`Delete mapping #${mapping.id}?`)) return;
    setError('');
    setMessage('');
    try {
      await supervisorDelegatesApi.delete(mapping.id);
      setMessage('Mapping deleted.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Supervisor Delegates</h1>
          <p className="text-sm text-slate-600">Create, update, filter, and delete supervisor-to-delegate mappings.</p>
        </div>
        <Button type="button" variant="outline" onClick={load}>Refresh</Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Filters</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label className="mb-1 block text-slate-700">Supervisor ID</Label>
            <Input value={filters.supervisorId} onChange={(event) => setFilters({ ...filters, supervisorId: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Delegate ID</Label>
            <Input value={filters.delegateId} onChange={(event) => setFilters({ ...filters, delegateId: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Active</Label>
            <select
              value={filters.isActive}
              onChange={(event) => setFilters({ ...filters, isActive: event.target.value })}
              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
            >
              <option value="">Any</option>
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" onClick={load}>Apply</Button>
            <Button type="button" variant="outline" onClick={() => setFilters({ supervisorId: '', delegateId: '', isActive: '' })}>Clear</Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={create} className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold text-slate-900">Create mapping</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label className="mb-1 block text-slate-700">Supervisor ID</Label>
              <Input value={form.supervisorId} onChange={(event) => setForm({ ...form, supervisorId: event.target.value })} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Delegate ID</Label>
              <Input value={form.delegateId} onChange={(event) => setForm({ ...form, delegateId: event.target.value })} />
            </div>
          </div>
          <Button className="mt-4">Create</Button>
        </form>

        {editing && (
          <form onSubmit={update} className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-slate-900">Update mapping #{editing.id}</h2>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={editIsActive} onChange={(event) => setEditIsActive(event.target.checked)} />
              Active
            </label>
            <div className="mt-4 flex gap-2">
              <Button>Update</Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Supervisor</th>
                <th className="px-4 py-3">Delegate</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={7} className="px-4 py-6 text-slate-500">Loading...</td></tr>}
              {!isLoading && mappings.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No mappings found.</td></tr>}
              {mappings.map((mapping) => (
                <tr key={mapping.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'supervisor.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'delegate.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'delegate.directBranch.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'isActive')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(mapping, 'createdAt')}</td>
                  <td className="space-x-2 px-4 py-3">
                    <Link href={`/supervisor-delegates/${mapping.id}`} className="text-sm font-medium text-slate-900 underline">Details</Link>
                    <button className="text-sm font-medium text-blue-700" onClick={() => { setEditing(mapping); setEditIsActive(Boolean(mapping.isActive)); }}>Edit</button>
                    <button className="text-sm font-medium text-red-700" onClick={() => remove(mapping)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
