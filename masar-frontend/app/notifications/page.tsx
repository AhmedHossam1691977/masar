'use client';

import { useEffect, useState } from 'react';
import { ApiError, notificationsApi } from '@/lib/api';
import { asArray, valueAt } from '@/components/module-page';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isRead, setIsRead] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setNotifications(asArray(await notificationsApi.list({ isRead })));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markOneRead = async (id: string | number) => {
    setError('');
    setMessage('');
    try {
      await notificationsApi.markRead(id);
      setMessage('Notification marked as read.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to mark notification read');
    }
  };

  const markAllRead = async () => {
    setError('');
    setMessage('');
    try {
      await notificationsApi.markAllRead();
      setMessage('All notifications marked as read.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to mark all notifications read');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-600">Current user notifications with read-state actions.</p>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={load}>Refresh</Button>
          <Button type="button" onClick={markAllRead}>Mark all read</Button>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="max-w-xs">
          <Label className="mb-1 block text-slate-700">Read filter</Label>
          <select
            value={isRead}
            onChange={(event) => setIsRead(event.target.value)}
            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900"
          >
            <option value="">All</option>
            <option value="false">Unread</option>
            <option value="true">Read</option>
          </select>
        </div>
        <div className="mt-4 flex gap-2">
          <Button type="button" onClick={load}>Apply</Button>
          <Button type="button" variant="outline" onClick={() => setIsRead('')}>Clear</Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Body</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Read</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={7} className="px-4 py-6 text-slate-500">Loading...</td></tr>}
              {!isLoading && notifications.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-slate-500">No notifications found.</td></tr>}
              {notifications.map((notification) => (
                <tr key={notification.id} className={notification.isRead ? 'bg-white' : 'bg-blue-50/50'}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(notification, 'id')}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{valueAt(notification, 'title')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(notification, 'body')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(notification, 'type')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(notification, 'isRead')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(notification, 'createdAt')}</td>
                  <td className="px-4 py-3">
                    <button
                      className="text-sm font-medium text-slate-900 underline disabled:text-slate-400"
                      disabled={notification.isRead}
                      onClick={() => markOneRead(notification.id)}
                    >
                      Mark read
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
