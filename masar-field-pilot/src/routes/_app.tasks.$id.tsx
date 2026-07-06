import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, tasksApi } from "@/lib/api";
import { firstRecord, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_app/tasks/$id")({
  component: TaskDetailPage,
});

function TaskDetailPage() {
  const { id } = Route.useParams();
  const [task, setTask] = useState<any>(null);
  const [comment, setComment] = useState('');
  const [attachment, setAttachment] = useState('');
  const [editingComment, setEditingComment] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      setTask(firstRecord(await tasksApi.get(id)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load task');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const submitComment = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editingComment) {
        await tasksApi.updateComment(id, editingComment.id, { comment, attachment });
        setEditingComment(null);
        setMessage('Comment updated.');
      } else {
        await tasksApi.addComment(id, comment, attachment);
        setMessage('Comment added.');
      }
      setComment('');
      setAttachment('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Comment request failed');
    }
  };

  const deleteComment = async (commentId: string | number) => {
    if (!confirm('Delete this comment?')) return;
    setError('');
    setMessage('');
    try {
      await tasksApi.deleteComment(id, commentId);
      setMessage('Comment deleted.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete comment failed');
    }
  };

  if (isLoading) return <p className="text-slate-600">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Task #{id}</h1>
        <Link to="/tasks" className="text-sm text-slate-600 underline">Back to tasks</Link>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
        {[
          ['id', 'ID'],
          ['title', 'Title'],
          ['status', 'Status'],
          ['priority', 'Priority'],
          ['assignedTo.name', 'Assigned to'],
          ['assignedBy.name', 'Assigned by'],
          ['branch.name', 'Branch'],
          ['dueDate', 'Due date'],
          ['locationAddress', 'Location'],
          ['description', 'Description'],
        ].map(([key, label]) => (
          <div key={key}>
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{valueAt(task, key)}</p>
          </div>
        ))}
      </div>

      <form onSubmit={submitComment} className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold text-slate-900">{editingComment ? `Edit comment #${editingComment.id}` : 'Add comment'}</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_260px]">
          <div>
            <Label className="mb-1 block text-slate-700">Comment</Label>
            <Input value={comment} onChange={(event) => setComment(event.target.value)} />
          </div>
          <div>
            <Label className="mb-1 block text-slate-700">Attachment</Label>
            <Input value={attachment} onChange={(event) => setAttachment(event.target.value)} />
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          <Button>{editingComment ? 'Update comment' : 'Add comment'}</Button>
          {editingComment && (
            <Button type="button" variant="outline" onClick={() => { setEditingComment(null); setComment(''); setAttachment(''); }}>
              Cancel edit
            </Button>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Comments</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3">Attachment</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(task?.comments || []).length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-slate-500">No comments found.</td></tr>}
              {(task?.comments || []).map((row: any) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 text-slate-700">{valueAt(row, 'id')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(row, 'user.name')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(row, 'comment')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(row, 'attachment')}</td>
                  <td className="px-4 py-3 text-slate-700">{valueAt(row, 'createdAt')}</td>
                  <td className="space-x-2 px-4 py-3">
                    <button className="text-sm font-medium text-blue-700 mr-2" onClick={() => { setEditingComment(row); setComment(row.comment || ''); setAttachment(row.attachment || ''); }}>Edit</button>
                    <button className="text-sm font-medium text-red-700" onClick={() => deleteComment(row.id)}>Delete</button>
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
