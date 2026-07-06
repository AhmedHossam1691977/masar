import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, chatApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_app/chat/$id")({
  component: ChatDetailPage,
});

function ChatDetailPage() {
  const { id } = Route.useParams();
  const [messages, setMessages] = useState<any[]>([]);
  const [body, setBody] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [readMessageIds, setReadMessageIds] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setMessages(asArray(await chatApi.messages(id)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load messages');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await chatApi.sendMessage(id, {
        message: body,
        attachmentUrl: attachmentUrl || undefined,
      });
      setBody('');
      setAttachmentUrl('');
      setNotice('Message sent.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send message');
    }
  };

  const markRead = async () => {
    setError('');
    setNotice('');
    try {
      const ids = readMessageIds
        .split(',')
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isFinite(value));
      await chatApi.markRead(id, ids.length > 0 ? ids : undefined);
      setNotice('Conversation marked as read.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to mark conversation read');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Chat #{id}</h1>
          <Link to="/chat" className="text-sm text-slate-600 underline">Back to chat</Link>
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Message IDs, comma-separated"
            value={readMessageIds}
            onChange={(event) => setReadMessageIds(event.target.value)}
            className="w-64"
          />
          <Button type="button" variant="outline" onClick={load}>Refresh</Button>
          <Button type="button" onClick={markRead}>Mark read</Button>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</p>}

      <form onSubmit={send} className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Send message</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_260px]">
          <div>
            <Label className="mb-1 block text-slate-700">Message</Label>
            <Input value={body} onChange={(event) => setBody(event.target.value)} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Attachment URL</Label>
            <Input value={attachmentUrl} onChange={(event) => setAttachmentUrl(event.target.value)} />
          </div>
        </div>
        <Button className="mt-4">Send</Button>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Messages</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Attachment</th>
                <th className="px-4 py-3">Read at</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-500">Loading...</td>
                </tr>
              )}
              {!isLoading && messages.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-500">No messages found.</td>
                </tr>
              )}
              {messages.map((message) => (
                <tr key={message.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'sender.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'message')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'attachmentUrl')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'readAt')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(message, 'createdAt')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
