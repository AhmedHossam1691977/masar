'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { ResourceDetailPage } from '@/components/module-page';
import { assetsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function AssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [assignUserId, setAssignUserId] = useState('');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [message, setMessage] = useState('');

  return (
    <ResourceDetailPage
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
          load: () => assetsApi.assignments(id),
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
      <div className="grid gap-4 md:grid-cols-2">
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
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
    </ResourceDetailPage>
  );
}
