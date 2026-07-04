'use client';

import { FormEvent, useEffect, useState } from 'react';
import { ApiError, trackingApi } from '@/lib/api';
import { asArray, firstRecord, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function TrackingPage() {
  const [latest, setLatest] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [delegateId, setDelegateId] = useState('');
  const [delegateLatest, setDelegateLatest] = useState<any>(null);
  const [delegateHistory, setDelegateHistory] = useState<any[]>([]);
  const [filters, setFilters] = useState({ branchId: '', userId: '' });
  const [historyFilters, setHistoryFilters] = useState({ from: '', to: '', limit: '100' });
  const [routeUserId, setRouteUserId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadLatest = async () => {
    setIsLoading(true);
    setError('');
    try {
      setLatest(asArray(await trackingApi.latestDelegates(filters)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load latest delegate locations');
    } finally {
      setIsLoading(false);
    }
  };

  const loadRoutes = async () => {
    setError('');
    try {
      setRoutes(asArray(await trackingApi.routeHistory({ userId: routeUserId || undefined })));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load route history');
    }
  };

  const loadDelegate = async (event?: FormEvent) => {
    event?.preventDefault();
    setError('');
    setMessage('');
    if (!delegateId) {
      setError('Delegate ID is required.');
      return;
    }

    try {
      const [latestData, historyData] = await Promise.all([
        trackingApi.delegateLatest(delegateId),
        trackingApi.delegateHistory(delegateId, {
          from: historyFilters.from || undefined,
          to: historyFilters.to || undefined,
          limit: historyFilters.limit || undefined,
        }),
      ]);
      setDelegateLatest(firstRecord(latestData));
      setDelegateHistory(asArray(historyData));
      setMessage(`Loaded delegate #${delegateId}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load delegate tracking detail');
    }
  };

  useEffect(() => {
    loadLatest();
    loadRoutes();
  }, []);

  const locationColumns = [
    ['id', 'ID'],
    ['user.name', 'Delegate'],
    ['user.directBranch.name', 'Branch'],
    ['latitude', 'Latitude'],
    ['longitude', 'Longitude'],
    ['accuracy', 'Accuracy'],
    ['speed', 'Speed'],
    ['batteryLevel', 'Battery'],
    ['recordedAt', 'Recorded'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tracking</h1>
          <p className="text-sm text-slate-600">HTTP-only tracking views. Manual refresh, no Socket.IO.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={loadLatest}>Refresh latest</Button>
          <Button type="button" variant="outline" onClick={loadRoutes}>Refresh routes</Button>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Latest delegate locations</h2>
        <div className="grid gap-3 md:grid-cols-[180px_180px_auto]">
          <div>
            <Label className="mb-1 block text-slate-700">Branch ID</Label>
            <Input value={filters.branchId} onChange={(event) => setFilters({ ...filters, branchId: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">User ID</Label>
            <Input value={filters.userId} onChange={(event) => setFilters({ ...filters, userId: event.target.value })} />
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" onClick={loadLatest}>Apply</Button>
            <Button type="button" variant="outline" onClick={() => setFilters({ branchId: '', userId: '' })}>Clear</Button>
          </div>
        </div>
      </section>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{locationColumns.map(([, label]) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={locationColumns.length} className="px-4 py-6 text-slate-500">Loading...</td></tr>}
              {!isLoading && latest.length === 0 && <tr><td colSpan={locationColumns.length} className="px-4 py-6 text-slate-500">No latest locations found.</td></tr>}
              {latest.map((row, index) => (
                <tr key={row.id ?? index}>
                  {locationColumns.map(([key]) => <td key={key} className="px-4 py-3 text-slate-700">{valueAt(row, key)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Delegate detail</h2>
        <form onSubmit={loadDelegate} className="grid gap-3 md:grid-cols-[160px_160px_160px_160px_auto]">
          <div>
            <Label className="mb-1 block text-slate-700">Delegate ID</Label>
            <Input value={delegateId} onChange={(event) => setDelegateId(event.target.value)} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">From</Label>
            <Input type="date" value={historyFilters.from} onChange={(event) => setHistoryFilters({ ...historyFilters, from: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">To</Label>
            <Input type="date" value={historyFilters.to} onChange={(event) => setHistoryFilters({ ...historyFilters, to: event.target.value })} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Limit</Label>
            <Input value={historyFilters.limit} onChange={(event) => setHistoryFilters({ ...historyFilters, limit: event.target.value })} />
          </div>
          <div className="flex items-end">
            <Button>Load delegate</Button>
          </div>
        </form>
        {delegateLatest && (
          <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-4">
            {locationColumns.slice(1).map(([key, label]) => (
              <div key={key}>
                <p className="text-xs uppercase text-slate-500">{label}</p>
                <p className="text-sm font-medium text-slate-900">{valueAt(delegateLatest, key)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Delegate location history</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{locationColumns.map(([, label]) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {delegateHistory.length === 0 && <tr><td colSpan={locationColumns.length} className="px-4 py-6 text-slate-500">Load a delegate to see history.</td></tr>}
              {delegateHistory.map((row, index) => (
                <tr key={row.id ?? index}>
                  {locationColumns.map(([key]) => <td key={key} className="px-4 py-3 text-slate-700">{valueAt(row, key)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Route history</h2>
        <div className="grid gap-3 md:grid-cols-[180px_auto]">
          <div>
            <Label className="mb-1 block text-slate-700">User ID</Label>
            <Input value={routeUserId} onChange={(event) => setRouteUserId(event.target.value)} />
          </div>
          <div className="flex items-end">
            <Button type="button" onClick={loadRoutes}>Load routes</Button>
          </div>
        </div>
      </section>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                {['ID', 'User', 'Vehicle', 'Task', 'Status', 'Started', 'Ended', 'Distance'].map((label) => <th key={label} className="px-4 py-3">{label}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {routes.length === 0 && <tr><td colSpan={8} className="px-4 py-6 text-slate-500">No routes found.</td></tr>}
              {routes.map((route) => (
                <tr key={route.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'user.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'vehicle.plateNumber')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'task.title')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'status')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'startedAt')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'endedAt')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(route, 'distance')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
