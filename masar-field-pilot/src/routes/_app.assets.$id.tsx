import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ResourceDetailPage } from "@/components/module-page";
import { assetsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_app/assets/$id")({
  component: AssetDetailPage,
});

function AssetDetailPage() {
  const { id } = Route.useParams();
  const [assignUserId, setAssignUserId] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [assignmentUserId, setAssignmentUserId] = useState('');
  const [returnedAt, setReturnedAt] = useState('');
  const [message, setMessage] = useState('');

  return (
    <ResourceDetailPage
      key={`${assignmentUserId}:${returnedAt}`}
      title={`Asset #${id}`}
      load={() => assetsApi.get(id)}
      fields={[
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'type', label: 'Type' },
        { key: 'serialNumber', label: 'Serial' },
        { key: 'branch.name', label: 'Branch' },
        { key: 'value', label: 'Value' },
        { key: 'status', label: 'Status' },
        { key: 'notes', label: 'Notes' },
      ]}
      sections={[
        {
          title: 'Assignment History',
          load: () => assetsApi.assignments(id, {
            userId: assignmentUserId || undefined,
            returnedAt: returnedAt || undefined,
          }),
          columns: [
            { key: 'id', label: 'ID' },
            { key: 'user.name', label: 'User' },
            { key: 'assignedBy.name', label: 'Assigned by' },
            { key: 'assignedAt', label: 'Assigned at' },
            { key: 'returnedAt', label: 'Returned at' },
            { key: 'handoverNotes', label: 'Handover notes' },
            { key: 'returnNotes', label: 'Return notes' },
          ],
        },
      ]}
    >
      <div className="grid gap-4 md:grid-cols-2 mt-6">
        <form className="rounded-lg border border-slate-200 bg-white p-4 md:col-span-2" onSubmit={(event) => event.preventDefault()}>
          <h2 className="mb-3 font-semibold text-slate-900">Assignment history filters</h2>
          <div className="grid gap-3 md:grid-cols-[180px_180px]">
            <div>
              <Label className="mb-1 block text-slate-700">User ID</Label>
              <Input value={assignmentUserId} onChange={(event) => setAssignmentUserId(event.target.value)} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Returned at</Label>
              <Input type="date" value={returnedAt} onChange={(event) => setReturnedAt(event.target.value)} />
            </div>
          </div>
        </form>
        <form
          className="rounded-lg border border-slate-200 bg-white p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await assetsApi.assign(id, { userId: Number(assignUserId), handoverNotes });
            setMessage('Asset assigned.');
          }}
        >
          <h2 className="mb-3 font-semibold text-slate-900">Assign asset</h2>
          <div className="space-y-3">
            <div>
              <Label className="mb-1 block text-slate-700">User ID</Label>
              <Input value={assignUserId} onChange={(event) => setAssignUserId(event.target.value)} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Handover notes</Label>
              <Input value={handoverNotes} onChange={(event) => setHandoverNotes(event.target.value)} />
            </div>
            <Button>Assign</Button>
          </div>
        </form>
        <form
          className="rounded-lg border border-slate-200 bg-white p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await assetsApi.returnAsset(id, { returnNotes });
            setMessage('Asset returned.');
          }}
        >
          <h2 className="mb-3 font-semibold text-slate-900">Return asset</h2>
          <div className="space-y-3">
            <div>
              <Label className="mb-1 block text-slate-700">Return notes</Label>
              <Input value={returnNotes} onChange={(event) => setReturnNotes(event.target.value)} />
            </div>
            <Button>Return</Button>
          </div>
        </form>
      </div>
      {message && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
    </ResourceDetailPage>
  );
}
