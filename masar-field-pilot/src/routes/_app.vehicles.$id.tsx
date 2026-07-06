import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { asArray, valueAt } from "@/components/module-page";
import { vehiclesApi } from "@/lib/api";

export const Route = createFileRoute("/_app/vehicles/$id")({
  component: VehicleDetailPage,
});

const blankHandover = { toUserId: '', odometerReading: '', fuelLevel: '', receiverNotes: '', hasIssue: false };
const blankCheck = { odometer: '', fuelLevel: '', condition: 'good', notes: '', checkedAt: '' };
const blankStatus = { status: 'available', odometerReading: '', notes: '', recordedAt: '' };

function cleanPayload(values: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

function DataTable({ title, rows, columns }: { title: string; rows: any[]; columns: { key: string; label: string }[] }) {
  return (
    <section className="rounded-md border bg-white p-4">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-4 py-3 font-semibold">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={columns.length}>
                  No records.
                </td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={row.id || index}>
                {columns.map((column) => (
                  <td key={column.key} className="px-4 py-3">
                    {String(valueAt(row, column.key) ?? '-')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function VehicleDetailPage() {
  const { id } = Route.useParams();
  const [vehicle, setVehicle] = useState<any>(null);
  const [currentHolder, setCurrentHolder] = useState<any>(null);
  const [handovers, setHandovers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [checks, setChecks] = useState<any[]>([]);
  const [statusLogs, setStatusLogs] = useState<any[]>([]);
  const [handoverForm, setHandoverForm] = useState(blankHandover);
  const [checkForm, setCheckForm] = useState(blankCheck);
  const [statusForm, setStatusForm] = useState(blankStatus);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const details = useMemo(
    () => [
      ['ID', valueAt(vehicle, 'id')],
      ['Plate', valueAt(vehicle, 'plateNumber')],
      ['Brand', valueAt(vehicle, 'brand')],
      ['Model', valueAt(vehicle, 'model')],
      ['Year', valueAt(vehicle, 'year')],
      ['Branch', valueAt(vehicle, 'branch.name')],
      ['Status', valueAt(vehicle, 'status')],
      ['Odometer', valueAt(vehicle, 'currentOdometer')],
    ],
    [vehicle]
  );

  async function load() {
    try {
      setIsLoading(true);
      setError('');
      const [vehicleResponse, holderResponse, handoversResponse, assignmentsResponse, checksResponse, statusResponse] = await Promise.all([
        vehiclesApi.get(id),
        vehiclesApi.currentHolder(id),
        vehiclesApi.handovers(id),
        vehiclesApi.assignments(id),
        vehiclesApi.checks(id),
        vehiclesApi.statusLogs(id),
      ]);
      setVehicle(valueAt(vehicleResponse, 'data') || valueAt(vehicleResponse, 'vehicle') || vehicleResponse);
      setCurrentHolder(valueAt(holderResponse, 'data') || valueAt(holderResponse, 'custody') || holderResponse);
      setHandovers(asArray(handoversResponse));
      setAssignments(asArray(assignmentsResponse));
      setChecks(asArray(checksResponse));
      setStatusLogs(asArray(statusResponse));
    } catch (err: any) {
      setError(err?.message || 'Could not load vehicle');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function submitHandover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setIsSaving(true);
      setError('');
      await vehiclesApi.handover(id, {
        vehicleId: Number(id),
        toUserId: Number(handoverForm.toUserId),
        odometerReading: Number(handoverForm.odometerReading),
        fuelLevel: Number(handoverForm.fuelLevel),
        receiverNotes: handoverForm.receiverNotes,
        hasIssue: Boolean(handoverForm.hasIssue),
      });
      setHandoverForm(blankHandover);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not create handover');
    } finally {
      setIsSaving(false);
    }
  }

  async function submitCheck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setIsSaving(true);
      setError('');
      await vehiclesApi.createCheck(
        id,
        cleanPayload({
          ...checkForm,
          odometer: checkForm.odometer ? Number(checkForm.odometer) : '',
          fuelLevel: checkForm.fuelLevel ? Number(checkForm.fuelLevel) : '',
        })
      );
      setCheckForm(blankCheck);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not create check');
    } finally {
      setIsSaving(false);
    }
  }

  async function submitStatusLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setIsSaving(true);
      setError('');
      await vehiclesApi.createStatusLog(
        id,
        cleanPayload({
          ...statusForm,
          odometerReading: statusForm.odometerReading ? Number(statusForm.odometerReading) : '',
        })
      );
      setStatusForm(blankStatus);
      await load();
    } catch (err: any) {
      setError(err?.message || 'Could not create status log');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Vehicles</p>
        <h1 className="text-2xl font-semibold text-slate-950">Vehicle #{id}</h1>
      </div>

      {error && <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {isLoading && <div className="rounded-md border bg-white p-6 text-sm text-slate-500">Loading...</div>}

      {!isLoading && !vehicle && !error && (
        <div className="rounded-md border bg-white p-6 text-sm text-slate-500">No vehicle found.</div>
      )}

      {vehicle && (
        <>
          <section className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Overview</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              {details.map(([label, value]) => (
                <div key={label} className="rounded-md border border-slate-100 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-sm text-slate-900">{value || '-'}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Current holder</h2>
            {!currentHolder || Object.keys(currentHolder).length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No active holder.</p>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-md border border-slate-100 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Custodian</p>
                  <p className="mt-1 text-sm text-slate-900">
                    {valueAt(currentHolder, 'custodian.name') || valueAt(currentHolder, 'user.name') || '-'}
                  </p>
                </div>
                <div className="rounded-md border border-slate-100 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Assigned at</p>
                  <p className="mt-1 text-sm text-slate-900">{valueAt(currentHolder, 'assignedAt') || '-'}</p>
                </div>
                <div className="rounded-md border border-slate-100 p-3">
                  <p className="text-xs font-medium uppercase text-slate-500">Notes</p>
                  <p className="mt-1 text-sm text-slate-900">{valueAt(currentHolder, 'notes') || '-'}</p>
                </div>
              </div>
            )}
          </section>

          <form onSubmit={submitHandover} className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Create handover</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="space-y-2">
                <Label>To user ID</Label>
                <Input required type="number" value={handoverForm.toUserId} onChange={(event) => setHandoverForm({ ...handoverForm, toUserId: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Odometer reading</Label>
                <Input required type="number" value={handoverForm.odometerReading} onChange={(event) => setHandoverForm({ ...handoverForm, odometerReading: event.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Fuel level</Label>
                <Input required type="number" value={handoverForm.fuelLevel} onChange={(event) => setHandoverForm({ ...handoverForm, fuelLevel: event.target.value })} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Receiver notes</Label>
                <Input value={handoverForm.receiverNotes} onChange={(event) => setHandoverForm({ ...handoverForm, receiverNotes: event.target.value })} />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={handoverForm.hasIssue} onChange={(event) => setHandoverForm({ ...handoverForm, hasIssue: event.target.checked })} />
                Reported issue
              </label>
            </div>
            <Button className="mt-4" type="submit" disabled={isSaving}>
              Create handover
            </Button>
          </form>

          <form onSubmit={submitCheck} className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Add check</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <Input placeholder="Odometer" type="number" value={checkForm.odometer} onChange={(event) => setCheckForm({ ...checkForm, odometer: event.target.value })} />
              <Input placeholder="Fuel level" type="number" value={checkForm.fuelLevel} onChange={(event) => setCheckForm({ ...checkForm, fuelLevel: event.target.value })} />
              <select className="rounded-md border border-slate-200 px-3 py-2 text-sm" value={checkForm.condition} onChange={(event) => setCheckForm({ ...checkForm, condition: event.target.value })}>
                <option value="good">good</option>
                <option value="needs_maintenance">needs_maintenance</option>
                <option value="damaged">damaged</option>
              </select>
              <Input type="datetime-local" value={checkForm.checkedAt} onChange={(event) => setCheckForm({ ...checkForm, checkedAt: event.target.value })} />
              <Input className="md:col-span-4" placeholder="Notes" value={checkForm.notes} onChange={(event) => setCheckForm({ ...checkForm, notes: event.target.value })} />
            </div>
            <Button className="mt-4" type="submit" disabled={isSaving}>
              Add check
            </Button>
          </form>

          <form onSubmit={submitStatusLog} className="rounded-md border bg-white p-4">
            <h2 className="text-lg font-semibold text-slate-950">Add status log</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <select className="rounded-md border border-slate-200 px-3 py-2 text-sm" value={statusForm.status} onChange={(event) => setStatusForm({ ...statusForm, status: event.target.value })}>
                <option value="available">available</option>
                <option value="in_use">in_use</option>
                <option value="maintenance">maintenance</option>
                <option value="out_of_service">out_of_service</option>
              </select>
              <Input placeholder="Odometer reading" type="number" value={statusForm.odometerReading} onChange={(event) => setStatusForm({ ...statusForm, odometerReading: event.target.value })} />
              <Input type="datetime-local" value={statusForm.recordedAt} onChange={(event) => setStatusForm({ ...statusForm, recordedAt: event.target.value })} />
              <Input placeholder="Notes" value={statusForm.notes} onChange={(event) => setStatusForm({ ...statusForm, notes: event.target.value })} />
            </div>
            <Button className="mt-4" type="submit" disabled={isSaving}>
              Add status log
            </Button>
          </form>

          <DataTable
            title="Handovers"
            rows={handovers}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'custodian.name', label: 'Custodian' },
              { key: 'odometerReading', label: 'Odometer' },
              { key: 'hasIssue', label: 'Issue' },
              { key: 'createdAt', label: 'Time' },
            ]}
          />
          <DataTable
            title="Assignments"
            rows={assignments}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'user.name', label: 'User' },
              { key: 'custodian.name', label: 'Custodian' },
              { key: 'assignedAt', label: 'Assigned at' },
              { key: 'returnedAt', label: 'Returned at' },
              { key: 'notes', label: 'Notes' },
            ]}
          />
          <DataTable
            title="Checks"
            rows={checks}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'checkedBy.name', label: 'Checked by' },
              { key: 'condition', label: 'Condition' },
              { key: 'odometer', label: 'Odometer' },
              { key: 'checkedAt', label: 'Checked at' },
            ]}
          />
          <DataTable
            title="Status logs"
            rows={statusLogs}
            columns={[
              { key: 'id', label: 'ID' },
              { key: 'status', label: 'Status' },
              { key: 'reportedByUser.name', label: 'Reported by' },
              { key: 'odometerReading', label: 'Odometer' },
              { key: 'recordedAt', label: 'Recorded at' },
            ]}
          />
        </>
      )}
    </main>
  );
}
