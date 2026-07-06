import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ResourcePage } from "@/components/module-page";
import { tasksApi } from "@/lib/api";
import { UserLookupInput } from "@/components/lookup-inputs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/tasks")({
  component: TasksPage,
});

function TasksPage() {
  const [reassigningTask, setReassigningTask] = useState<any>(null);
  const [newAssignedToId, setNewAssignedToId] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <ResourcePage
        key={refreshKey}
        title="Tasks"
        description="Create, filter, edit, cancel, reassign, and update task status."
        load={tasksApi.list}
        create={tasksApi.create}
        update={tasksApi.update}
        detailBasePath="/tasks"
        filters={[
          { name: 'page', label: 'Page', type: 'number' },
          { name: 'limit', label: 'Limit', type: 'number' },
          { name: 'keyword', label: 'Keyword' },
          { name: 'sort', label: 'Sort' },
          { name: 'fields', label: 'Fields' },
          { name: 'status', label: 'Status', type: 'select', options: ['pending', 'in_progress', 'done', 'completed', 'cancelled'] },
          { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'urgent'] },
          { name: 'branchId', label: 'Branch ID', type: 'number' },
          { name: 'assignedById', label: 'Assigned by ID', type: 'number' },
          { name: 'assignedToId', label: 'Assigned to ID', type: 'number' },
        ]}
        formFields={[
          { name: 'title', label: 'Title', required: true },
          { name: 'description', label: 'Description', type: 'textarea' },
          { name: 'assignedToId', label: 'Assigned to ID', type: 'number', required: true },
          { name: 'branchId', label: 'Branch ID', type: 'number' },
          { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high', 'urgent'] },
          { name: 'dueDate', label: 'Due date', type: 'datetime-local' },
          { name: 'locationAddress', label: 'Location address' },
          { name: 'latitude', label: 'Latitude', type: 'number' },
          { name: 'longitude', label: 'Longitude', type: 'number' },
        ]}
        columns={[
          { key: 'id', label: 'ID' },
          { key: 'title', label: 'Title' },
          { key: 'assignedTo.name', label: 'Assigned to' },
          { key: 'branch.name', label: 'Branch' },
          { key: 'status', label: 'Status' },
          { key: 'priority', label: 'Priority' },
          { key: 'dueDate', label: 'Due date' },
        ]}
        actions={[
          {
            label: 'Reassign',
            run: async (record) => {
              setReassigningTask(record);
            },
          },
          {
            label: 'Status',
            run: async (record) => {
              const status = prompt('New status: pending, in_progress, done, completed, cancelled', record.status || 'in_progress');
              if (!status) return;
              const note = prompt('Status note (optional)', '');
              const attachmentUrl = prompt('Attachment URL (optional)', '');
              await tasksApi.updateStatus(record.id, status, note || undefined, attachmentUrl || undefined);
            },
          },
          { label: 'Cancel', run: (record) => tasksApi.cancel(record.id), confirm: 'Cancel this task?' },
        ]}
      />

      <Dialog open={!!reassigningTask} onOpenChange={(open) => !open && setReassigningTask(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Task #{reassigningTask?.id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="mb-2 block text-sm font-medium text-slate-700">New Assigned User</Label>
              <UserLookupInput
                value={newAssignedToId}
                onChange={(val) => setNewAssignedToId(String(val))}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReassigningTask(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  if (!newAssignedToId) return;
                  await tasksApi.reassign(reassigningTask.id, Number(newAssignedToId));
                  setReassigningTask(null);
                  setNewAssignedToId('');
                  setRefreshKey((prev) => prev + 1);
                }}
              >
                Confirm Reassign
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
