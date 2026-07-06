import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ApiError, notificationsApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_app/notifications")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const navigate = useNavigate();
  const { locale } = useI18n();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isRead, setIsRead] = useState('');
  const [page, setPage] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setNotifications(asArray(await notificationsApi.list({ isRead, page, limit })));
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
        <div className="grid gap-3 md:grid-cols-3">
          <div>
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
          <div>
            <Label className="mb-1 block text-slate-700">Page</Label>
            <Input value={page} onChange={(event) => setPage(event.target.value)} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Limit</Label>
            <Input value={limit} onChange={(event) => setLimit(event.target.value)} />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button type="button" onClick={load}>Apply</Button>
          <Button type="button" variant="outline" onClick={() => { setIsRead(''); setPage(''); setLimit(''); }}>Clear</Button>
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
                  <td className="px-4 py-3 flex items-center gap-3">
                    <button
                      className="text-sm font-medium text-slate-900 underline disabled:text-slate-400"
                      disabled={notification.isRead}
                      onClick={() => markOneRead(notification.id)}
                    >
                      {locale === 'ar' ? 'تعليم كمقروء' : 'Mark read'}
                    </button>
                    {notification.type === 'vehicle_handover_requested' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (!notification.isRead) {
                            await notificationsApi.markRead(notification.id);
                          }
                          navigate({ to: "/vehicles/handovers" });
                        }}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50 py-1 px-2.5 h-7 text-xs font-semibold"
                      >
                        {locale === 'ar' ? 'عرض الطلب' : 'View Request'}
                      </Button>
                    )}
                    {notification.type === 'chat_message' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (!notification.isRead) {
                            await notificationsApi.markRead(notification.id);
                          }
                          await load();
                          const parsedData = typeof notification.data === 'string'
                            ? JSON.parse(notification.data)
                            : notification.data;
                          window.dispatchEvent(new CustomEvent("open-chat-peer", {
                            detail: {
                              peerId: parsedData?.senderId,
                              chatId: parsedData?.chatId
                            }
                          }));
                        }}
                        className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 py-1 px-2.5 h-7 text-xs font-semibold"
                      >
                        {locale === 'ar' ? 'افتح الدردشة' : 'Open Chat'}
                      </Button>
                    )}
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
