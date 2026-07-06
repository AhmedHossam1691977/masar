import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, chatApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserLookupInput, BranchLookupInput } from "@/components/lookup-inputs";

export const Route = createFileRoute("/_app/chat")({
  component: ChatPage,
});

function ChatPage() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [directMessages, setDirectMessages] = useState<any[]>([]);
  const [supervisorId, setSupervisorId] = useState('');
  const [delegateId, setDelegateId] = useState('');
  const [directSenderId, setDirectSenderId] = useState('');
  const [directReceiverId, setDirectReceiverId] = useState('');
  const [directBranchId, setDirectBranchId] = useState('');
  const [directPage, setDirectPage] = useState('');
  const [directLimit, setDirectLimit] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [sendBranchId, setSendBranchId] = useState('');
  const [directBody, setDirectBody] = useState('');
  const [directAttachment, setDirectAttachment] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const conversationData = await chatApi.conversations();
      setConversations(asArray(conversationData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load chat data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadDirectThread = async () => {
    setError('');
    setMessage('');
    if (!directSenderId || !directReceiverId) {
      setError('Sender ID and Receiver ID are required to load a direct-message thread.');
      return;
    }

    try {
      const directData = await chatApi.directMessages({
        senderId: Number(directSenderId),
        receiverId: Number(directReceiverId),
        branchId: directBranchId ? Number(directBranchId) : undefined,
        page: directPage || undefined,
        limit: directLimit || undefined,
      });
      setDirectMessages(asArray(directData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load direct messages');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createConversation = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await chatApi.getOrCreate({
        supervisorId: supervisorId ? Number(supervisorId) : undefined,
        delegateId: delegateId ? Number(delegateId) : undefined,
      });
      setSupervisorId('');
      setDelegateId('');
      setMessage('Conversation ready.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create conversation');
    }
  };

  const sendDirect = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await chatApi.sendDirectMessage({
        branchId: sendBranchId ? Number(sendBranchId) : undefined,
        receiverId: Number(receiverId),
        body: directBody,
        attachment: directAttachment || undefined,
      });
      setReceiverId('');
      setSendBranchId('');
      setDirectBody('');
      setDirectAttachment('');
      setMessage('Direct message sent.');
      await load();
      if (directSenderId && directReceiverId) {
        await loadDirectThread();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send direct message');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Chat</h1>
          <p className="text-sm text-slate-600">
            HTTP chat surface only. Use manual refresh; no Socket.IO is used here.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={load}>
          Refresh
        </Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={createConversation} className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold text-slate-900">Get or create conversation</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <Label className="mb-1 block text-slate-700">Supervisor ID</Label>
              <UserLookupInput value={supervisorId} onChange={(val) => setSupervisorId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Delegate ID</Label>
              <UserLookupInput value={delegateId} onChange={(val) => setDelegateId(String(val))} />
            </div>
          </div>
          <Button className="mt-4">Create / open</Button>
        </form>

        <form onSubmit={sendDirect} className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold text-slate-900">Send direct message</h2>
          <div className="grid gap-3 md:grid-cols-[160px_160px_1fr_1fr]">
            <div>
              <Label className="mb-1 block text-slate-700">Branch ID</Label>
              <BranchLookupInput value={sendBranchId} onChange={(val) => setSendBranchId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Receiver ID</Label>
              <UserLookupInput value={receiverId} onChange={(val) => setReceiverId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Message</Label>
              <Input value={directBody} onChange={(event) => setDirectBody(event.target.value)} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Attachment</Label>
              <Input value={directAttachment} onChange={(event) => setDirectAttachment(event.target.value)} />
            </div>
          </div>
          <Button className="mt-4">Send direct</Button>
        </form>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Conversations</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Supervisor</th>
                <th className="px-4 py-3">Delegate</th>
                <th className="px-4 py-3">Last message</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-500">Loading...</td>
                </tr>
              )}
              {!isLoading && conversations.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-500">No conversations found.</td>
                </tr>
              )}
              {conversations.map((conversation) => (
                <tr key={conversation.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(conversation, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(conversation, 'supervisor.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(conversation, 'delegate.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(conversation, 'lastMessageAt')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(conversation, 'isActive')}</td>
                  <td className="px-4 py-3">
                    <Link to={`/chat/${conversation.id}`} className="text-sm font-medium text-slate-900 underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="font-semibold text-slate-900">Direct Messages</h2>
          <p className="text-xs text-slate-500">Load a direct thread with senderId and receiverId query params.</p>
          <div className="mt-3 grid gap-3 md:grid-cols-[160px_160px_160px_120px_120px_auto]">
            <div>
              <Label className="mb-1 block text-slate-700">Sender ID</Label>
              <UserLookupInput value={directSenderId} onChange={(val) => setDirectSenderId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Receiver ID</Label>
              <UserLookupInput value={directReceiverId} onChange={(val) => setDirectReceiverId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Branch ID</Label>
              <BranchLookupInput value={directBranchId} onChange={(val) => setDirectBranchId(String(val))} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Page</Label>
              <Input value={directPage} onChange={(event) => setDirectPage(event.target.value)} />
            </div>
            <div>
              <Label className="mb-1 block text-slate-700">Limit</Label>
              <Input value={directLimit} onChange={(event) => setDirectLimit(event.target.value)} />
            </div>
            <div className="flex items-end">
              <Button type="button" onClick={loadDirectThread}>Load thread</Button>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Receiver</th>
                <th className="px-4 py-3">Body</th>
                <th className="px-4 py-3">Read</th>
                <th className="px-4 py-3">Sent</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {directMessages.map((direct) => (
                <tr key={direct.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'sender.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'receiver.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'body')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'isRead')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(direct, 'sentAt')}</td>
                  <td className="px-4 py-3">
                    <button
                      className="text-sm font-medium text-slate-900 underline"
                      onClick={async () => {
                        await chatApi.markDirectRead(direct.id);
                        await loadDirectThread();
                      }}
                    >
                      Mark read
                    </button>
                  </td>
                </tr>
              ))}
              {!isLoading && directMessages.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-slate-500">No direct messages found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
