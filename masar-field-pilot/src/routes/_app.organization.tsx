import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, organizationApi } from "@/lib/api";
import { valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_app/organization")({
  component: OrganizationPage,
});

const blank = {
  name: '',
  taxNumber: '',
  commercialRegister: '',
  status: 'active',
};

function OrganizationPage() {
  const [organization, setOrganization] = useState<any>(null);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await organizationApi.get() as any;
      const current = data.organization || data;
      setOrganization(current);
      if (current) {
        setForm({
          name: current.name || '',
          taxNumber: current.taxNumber || '',
          commercialRegister: current.commercialRegister || '',
          status: current.status || 'active',
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load organization');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (event: FormEvent, mode: 'auto' | 'put' | 'patch' = 'auto') => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSaving(true);
    try {
      const payload = {
        name: form.name,
        taxNumber: form.taxNumber || null,
        commercialRegister: form.commercialRegister || null,
        status: form.status,
      };
      const data =
        mode === 'put'
          ? await organizationApi.replace(payload)
          : mode === 'patch'
            ? await organizationApi.update(payload)
            : organization?.id
              ? await organizationApi.update(payload)
              : await organizationApi.create(payload);
      const current = (data as any).organization || data;
      setOrganization(current);
      setMessage(mode === 'put' ? 'Organization replaced.' : organization?.id ? 'Organization updated.' : 'Organization created.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Organization</h1>
        <p className="text-sm text-slate-600">Single organization profile. Uses PATCH when a record exists, POST when none exists.</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      {isLoading ? (
        <p className="text-slate-600">Loading...</p>
      ) : (
        <>
          <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-4">
            {[
              ['id', 'ID'],
              ['name', 'Name'],
              ['taxNumber', 'Tax number'],
              ['commercialRegister', 'Commercial register'],
              ['status', 'Status'],
              ['branches.length', 'Branches'],
            ].map(([key, label]) => (
              <div key={key}>
                <p className="text-xs uppercase text-slate-500">{label}</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{organization ? valueAt(organization, key) : '-'}</p>
              </div>
            ))}
          </div>

          <form onSubmit={(event) => save(event)} className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-4 font-semibold text-slate-900">{organization?.id ? 'Edit organization' : 'Create organization'}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label className="mb-1 block text-slate-700">Name</Label>
                <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </div>
              <div>
                <Label className="mb-1 block text-slate-700">Status</Label>
                <select
                  value={form.status}
                  onChange={(event) => setForm({ ...form, status: event.target.value })}
                  className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                </select>
              </div>
              <div>
                <Label className="mb-1 block text-slate-700">Tax number</Label>
                <Input value={form.taxNumber} onChange={(event) => setForm({ ...form, taxNumber: event.target.value })} />
              </div>
              <div>
                <Label className="mb-1 block text-slate-700">Commercial register</Label>
                <Input value={form.commercialRegister} onChange={(event) => setForm({ ...form, commercialRegister: event.target.value })} />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={isSaving}>{isSaving ? 'Saving...' : 'Save organization'}</Button>
              <Button type="button" variant="outline" disabled={isSaving} onClick={(event) => save(event as unknown as FormEvent, 'put')}>
                Save with PUT
              </Button>
              <Button type="button" variant="outline" disabled={isSaving} onClick={(event) => save(event as unknown as FormEvent, 'patch')}>
                Save with PATCH
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
