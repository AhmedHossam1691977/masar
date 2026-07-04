'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { ApiError, fuelApi } from '@/lib/api';
import { asArray, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const blankForm = {
  vehicleId: '',
  delegateId: '',
  liters: '',
  pricePerLiter: '',
  totalCost: '',
  stationName: '',
  odometer: '',
  odometerReading: '',
  fueledAt: '',
  recordedAt: '',
};

const toFormData = (values: typeof blankForm, receiptImage: File | null) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== '') data.append(key, value);
  });
  if (receiptImage) data.append('receiptImage', receiptImage);
  return data;
};

export default function FuelLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [filters, setFilters] = useState({
    vehicleId: '',
    userId: '',
    approvalStatus: '',
    dateFrom: '',
    dateTo: '',
  });
  const [form, setForm] = useState(blankForm);
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [rejecting, setRejecting] = useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setLogs(asArray(await fuelApi.list(filters)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load fuel logs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (record: any) => {
    setEditing(record);
    setReceiptImage(null);
    setForm({
      vehicleId: String(record.vehicleId || ''),
      delegateId: String(record.delegateId || ''),
      liters: String(record.liters || ''),
      pricePerLiter: String(record.pricePerLiter || ''),
      totalCost: String(record.totalCost || ''),
      stationName: record.stationName || '',
      odometer: String(record.odometer || ''),
      odometerReading: String(record.odometerReading || ''),
      fueledAt: record.fueledAt ? String(record.fueledAt).slice(0, 16) : '',
      recordedAt: record.recordedAt ? String(record.recordedAt).slice(0, 16) : '',
    });
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = toFormData(form, receiptImage);
      if (editing) {
        await fuelApi.update(editing.id, payload);
        setMessage('Fuel log updated.');
      } else {
        await fuelApi.create(payload);
        setMessage('Fuel log created.');
      }
      setEditing(null);
      setForm(blankForm);
      setReceiptImage(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const approve = async (record: any) => {
    if (!confirm(`Approve fuel log #${record.id}?`)) return;
    await fuelApi.approve(record.id);
    setMessage('Fuel log approved.');
    await load();
  };

  const reject = async (event: FormEvent) => {
    event.preventDefault();
    if (!rejecting) return;
    setError('');
    setMessage('');
    try {
      await fuelApi.reject(rejecting.id, rejectionReason);
      setRejecting(null);
      setRejectionReason('');
      setMessage('Fuel log rejected.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Reject failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fuel Logs</h1>
          <p className="text-sm text-slate-600">Create, edit, approve, reject, and upload receipt images.</p>
        </div>
        <Button variant="outline" type="button" onClick={load}>Refresh</Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Filters</h2>
        <div className="grid gap-3 md:grid-cols-5">
          {[
            ['vehicleId', 'Vehicle ID'],
            ['userId', 'User ID'],
            ['dateFrom', 'Date from'],
            ['dateTo', 'Date to'],
          ].map(([key, label]) => (
            <div key={key}>
              <Label className="mb-1 block text-slate-700">{label}</Label>
              <Input
                type={key.startsWith('date') ? 'date' : 'text'}
                value={(filters as any)[key]}
                onChange={(event) => setFilters({ ...filters, [key]: event.target.value })}
              />
            </div>
          ))}
          <div>
            <Label className="mb-1 block text-slate-700">Approval status</Label>
            <select
              value={filters.approvalStatus}
              onChange={(event) => setFilters({ ...filters, approvalStatus: event.target.value })}
              className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
            >
              <option value="">Any</option>
              <option value="pending">pending</option>
              <option value="approved">approved</option>
              <option value="rejected">rejected</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button type="button" onClick={load}>Apply</Button>
          <Button type="button" variant="outline" onClick={() => setFilters({ vehicleId: '', userId: '', approvalStatus: '', dateFrom: '', dateTo: '' })}>Clear</Button>
        </div>
      </div>

      <form onSubmit={save} className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">{editing ? `Edit fuel log #${editing.id}` : 'Create fuel log'}</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ['vehicleId', 'Vehicle ID'],
            ['delegateId', 'Delegate ID'],
            ['liters', 'Liters'],
            ['pricePerLiter', 'Price per liter'],
            ['totalCost', 'Total cost'],
            ['stationName', 'Station name'],
            ['odometer', 'Odometer'],
            ['odometerReading', 'Odometer reading'],
          ].map(([key, label]) => (
            <div key={key}>
              <Label className="mb-1 block text-slate-700">{label}</Label>
              <Input value={(form as any)[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
            </div>
          ))}
          <div>
            <Label className="mb-1 block text-slate-700">Fueled at</Label>
            <Input type="datetime-local" value={form.fueledAt} onChange={(event) => setForm({ ...form, fueledAt: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Recorded at</Label>
            <Input type="datetime-local" value={form.recordedAt} onChange={(event) => setForm({ ...form, recordedAt: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Receipt image</Label>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setReceiptImage(event.target.files?.[0] || null)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-slate-900"
            />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button>{editing ? 'Update' : 'Create'}</Button>
          {editing && (
            <Button type="button" variant="outline" onClick={() => { setEditing(null); setForm(blankForm); setReceiptImage(null); }}>
              Cancel edit
            </Button>
          )}
        </div>
      </form>

      {rejecting && (
        <form onSubmit={reject} className="rounded-lg border border-red-200 bg-red-50 p-4">
          <h2 className="mb-3 font-semibold text-red-900">Reject fuel log #{rejecting.id}</h2>
          <Label className="mb-1 block text-red-900">Rejection reason</Label>
          <Input value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} />
          <div className="mt-4 flex gap-2">
            <Button>Confirm reject</Button>
            <Button type="button" variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Liters</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Station</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={9} className="px-4 py-6 text-slate-500">Loading...</td></tr>}
              {!isLoading && logs.length === 0 && <tr><td colSpan={9} className="px-4 py-6 text-slate-500">No fuel logs found.</td></tr>}
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'vehicle.plateNumber')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'user.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'liters')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'totalCost')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'stationName')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(log, 'approvalStatus')}</td>
                  <td className="px-4 py-3 text-slate-700">{log.receiptImageUrl || log.receiptImage ? 'Uploaded' : '-'}</td>
                  <td className="space-x-2 px-4 py-3">
                    <Link href={`/fuel-logs/${log.id}`} className="text-sm font-medium text-slate-900 underline">Details</Link>
                    <button className="text-sm font-medium text-blue-700" onClick={() => startEdit(log)}>Edit</button>
                    <button className="text-sm font-medium text-green-700" onClick={() => approve(log)}>Approve</button>
                    <button className="text-sm font-medium text-amber-700" onClick={() => setRejecting(log)}>Reject</button>
                    <button
                      className="text-sm font-medium text-red-700"
                      onClick={async () => {
                        if (!confirm(`Delete fuel log #${log.id}?`)) return;
                        await fuelApi.delete(log.id);
                        await load();
                      }}
                    >
                      Delete
                    </button>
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
