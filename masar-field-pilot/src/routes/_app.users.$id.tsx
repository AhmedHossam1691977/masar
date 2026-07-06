import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { asArray, valueAt } from "@/components/module-page";
import { usersApi } from "@/lib/api";

export const Route = createFileRoute("/_app/users/$id")({
  component: UserDetailPage,
});

function UserDetailPage() {
  const { id } = Route.useParams();
  const [user, setUser] = useState<any>(null);
  const [supervisedBranches, setSupervisedBranches] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const rows = useMemo(
    () => [
      ['ID', valueAt(user, 'id')],
      ['Name', valueAt(user, 'name')],
      ['Email', valueAt(user, 'email')],
      ['Phone', valueAt(user, 'phone')],
      ['Role', valueAt(user, 'roleDetails.name') || valueAt(user, 'role.name')],
      ['Branch', valueAt(user, 'directBranch.name') || valueAt(user, 'branch.name')],
      ['Status', valueAt(user, 'status')],
      ['Last login', valueAt(user, 'lastLoginAt')],
    ],
    [user]
  );

  async function load() {
    try {
      setIsLoading(true);
      setError('');
      const [userResponse, branchesResponse] = await Promise.all([
        usersApi.get(id),
        usersApi.supervisedBranches(id),
      ]);
      setUser(valueAt(userResponse, 'data') || valueAt(userResponse, 'user') || userResponse);
      setSupervisedBranches(asArray(branchesResponse));
    } catch (err: any) {
      setError(err?.message || 'Could not load user');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function uploadImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    try {
      setIsSaving(true);
      setError('');
      await usersApi.uploadImage(id, formData);
      setFile(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not upload image');
    } finally {
      setIsSaving(false);
    }
  }

  async function uploadProfileImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profileFile) return;
    const formData = new FormData();
    formData.append('image', profileFile);
    try {
      setIsSaving(true);
      setError('');
      await usersApi.uploadProfileImage(id, formData);
      setProfileFile(null);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not upload profile image');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Users</p>
        <h1 className="text-2xl font-semibold text-slate-950">User #{id}</h1>
      </div>

      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {isLoading && <div className="rounded-md border bg-white p-6 text-sm text-slate-500">Loading...</div>}

      {!isLoading && !user && !error && (
        <div className="rounded-md border bg-white p-6 text-sm text-slate-500">No user found.</div>
      )}

      {user && (
        <>
          <section className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Profile</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {rows.map(([label, value]) => (
                <div key={label} className="rounded-md border border-slate-100 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-sm text-slate-900">{value || '-'}</p>
                </div>
              ))}
            </div>
          </section>

          <form onSubmit={uploadImage} className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Upload image endpoint</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <div className="space-y-2">
                <Label htmlFor="image">Image file for /users/:id/image</Label>
                <Input id="image" type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] || null)} />
              </div>
              <Button type="submit" disabled={!file || isSaving}>
                {isSaving ? 'Uploading...' : 'Upload image'}
              </Button>
            </div>
          </form>

          <form onSubmit={uploadProfileImage} className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Upload profile-image endpoint</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
              <div className="space-y-2">
                <Label htmlFor="profile-image">Image file for /users/:id/profile-image</Label>
                <Input id="profile-image" type="file" accept="image/*" onChange={(event) => setProfileFile(event.target.files?.[0] || null)} />
              </div>
              <Button type="submit" disabled={!profileFile || isSaving}>
                {isSaving ? 'Uploading...' : 'Upload profile image'}
              </Button>
            </div>
          </form>

          <section className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Supervised branches</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID</th>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {supervisedBranches.length === 0 && (
                    <tr>
                      <td className="px-4 py-6 text-slate-500" colSpan={4}>
                        No supervised branches.
                      </td>
                    </tr>
                  )}
                  {supervisedBranches.map((branch) => (
                    <tr key={branch.id}>
                      <td className="px-4 py-3">{branch.id}</td>
                      <td className="px-4 py-3">{branch.name || '-'}</td>
                      <td className="px-4 py-3">{branch.code || '-'}</td>
                      <td className="px-4 py-3">{branch.status || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
