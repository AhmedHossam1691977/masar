import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, branchesApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_app/branches/$id")({
  component: BranchDetailPage,
});

const branchFields = [
  ['id', 'ID'],
  ['name', 'Name'],
  ['code', 'Code'],
  ['address', 'Address'],
  ['status', 'Status'],
  ['primarySupervisor.name', 'Primary supervisor'],
];

const userColumns = [
  ['id', 'ID'],
  ['name', 'Name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['roleDetails.name', 'Role'],
];

function UserTable({
  title,
  rows,
  onRemove,
}: {
  title: string;
  rows: any[];
  onRemove: (userId: string | number) => Promise<void>;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              {userColumns.map(([key, label]) => (
                <th key={key} className="px-4 py-3">{label}</th>
              ))}
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id}>
                {userColumns.map(([key]) => (
                  <td key={key} className="px-4 py-3 text-slate-700">{valueAt(row, key)}</td>
                ))}
                <td className="px-4 py-3">
                  <button
                    className="text-sm font-medium text-red-700"
                    onClick={async () => {
                      if (!confirm(`Remove user #${row.id}?`)) return;
                      await onRemove(row.id);
                    }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={userColumns.length + 1} className="px-4 py-6 text-slate-500">
                  No users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AddUserForm({
  title,
  onSubmit,
}: {
  title: string;
  onSubmit: (userId: number) => Promise<void>;
}) {
  const [userId, setUserId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await onSubmit(Number(userId));
      setUserId('');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-3 font-semibold text-slate-900">{title}</h2>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <Label className="mb-1 block text-slate-700">User ID</Label>
          <Input value={userId} onChange={(event) => setUserId(event.target.value)} />
        </div>
        <Button disabled={isSaving}>{isSaving ? 'Saving...' : 'Add'}</Button>
      </div>
    </form>
  );
}

function BranchDetailPage() {
  const { id } = Route.useParams();
  const [branch, setBranch] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [supervisors, setSupervisors] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [branchData, memberData, supervisorData] = await Promise.all([
        branchesApi.get(id),
        branchesApi.members(id),
        branchesApi.supervisors(id),
      ]);
      setBranch((branchData as any).branch || branchData);
      setMembers(asArray(memberData));
      setSupervisors(asArray(supervisorData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load branch');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const runAndRefresh = async (action: () => Promise<void>, success: string) => {
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    }
  };

  if (isLoading) return <p className="text-slate-600">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Branch #{id}</h1>
        <Link to="/branches" className="text-sm text-slate-600 underline">Back to branches</Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
        {branchFields.map(([key, label]) => (
          <div key={key}>
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{valueAt(branch, key)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <AddUserForm
          title="Add member"
          onSubmit={(userId) =>
            runAndRefresh(() => branchesApi.addMember(id, userId).then(() => undefined), 'Member added.')
          }
        />
        <AddUserForm
          title="Assign supervisor"
          onSubmit={(userId) =>
            runAndRefresh(() => branchesApi.addSupervisor(id, userId).then(() => undefined), 'Supervisor assigned.')
          }
        />
      </div>

      <UserTable
        title="Current Members"
        rows={members}
        onRemove={(userId) =>
          runAndRefresh(() => branchesApi.removeMember(id, userId).then(() => undefined), 'Member removed.')
        }
      />

      <UserTable
        title="Supervisors"
        rows={supervisors}
        onRemove={(userId) =>
          runAndRefresh(() => branchesApi.removeSupervisor(id, userId).then(() => undefined), 'Supervisor removed.')
        }
      />
    </div>
  );
}
