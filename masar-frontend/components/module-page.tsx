'use client';

import Link from 'next/link';
import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type FieldConfig = {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime-local' | 'textarea' | 'select' | 'checkbox';
  options?: string[];
  placeholder?: string;
  required?: boolean;
};

export type ColumnConfig = {
  key: string;
  label: string;
  render?: (record: any) => ReactNode;
};

export type RowAction = {
  label: string;
  run: (record: any) => Promise<any>;
  variant?: 'default' | 'outline' | 'destructive';
  confirm?: string;
};

const arrayKeys = [
  'items',
  'users',
  'roles',
  'permissions',
  'branches',
  'tasks',
  'assets',
  'vehicles',
  'fuelLogs',
  'logs',
  'notifications',
  'messages',
  'conversations',
  'supervisorDelegates',
  'mappings',
  'delegates',
  'supervisors',
  'locations',
  'routes',
  'assignments',
  'checks',
  'statusLogs',
  'handovers',
];

export const asArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  for (const key of arrayKeys) {
    if (Array.isArray(payload[key])) return payload[key];
  }

  const nestedData = payload.data;
  if (nestedData && nestedData !== payload) return asArray(nestedData);

  const firstArray = Object.values(payload).find(Array.isArray);
  return Array.isArray(firstArray) ? firstArray : [];
};

export const firstRecord = (payload: any): any => {
  if (!payload || typeof payload !== 'object') return payload;
  if (Array.isArray(payload)) return payload[0];
  if (payload.data && payload.data !== payload) return firstRecord(payload.data);
  for (const key of ['user', 'role', 'branch', 'task', 'asset', 'vehicle', 'fuelLog', 'organization', 'notification']) {
    if (payload[key]) return payload[key];
  }
  return payload;
};

export const valueAt = (record: any, key: string) => {
  const value = key.split('.').reduce((acc, part) => acc?.[part], record);
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return value.name || value.title || value.slug || value.id || JSON.stringify(value);
  return String(value);
};

const toPayload = (fields: FieldConfig[], values: Record<string, any>) => {
  return fields.reduce((payload, field) => {
    const raw = values[field.name];
    if (raw === undefined || raw === '') return payload;
    if (field.type === 'number') {
      payload[field.name] = Number(raw);
    } else if (field.type === 'checkbox') {
      payload[field.name] = Boolean(raw);
    } else {
      payload[field.name] = raw;
    }
    return payload;
  }, {} as Record<string, any>);
};

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: any;
  onChange: (value: any) => void;
}) {
  if (field.type === 'textarea') {
    return (
      <textarea
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder}
        className="min-h-24 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      />
    );
  }

  if (field.type === 'select') {
    return (
      <select
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      >
        <option value="">Any</option>
        {field.options?.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === 'checkbox') {
    return (
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-300"
      />
    );
  }

  return (
    <Input
      value={value || ''}
      type={field.type || 'text'}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.placeholder}
    />
  );
}

function InlineForm({
  title,
  fields,
  initialValues,
  submitLabel,
  onSubmit,
}: {
  title: string;
  fields: FieldConfig[];
  initialValues?: Record<string, any>;
  submitLabel: string;
  onSubmit: (payload: Record<string, any>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, any>>(initialValues || {});
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setValues(initialValues || {});
  }, [initialValues]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await onSubmit(toPayload(fields, values));
      if (!initialValues) setValues({});
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="mb-4 text-base font-semibold text-slate-900">{title}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {fields.map((field) => (
          <div key={field.name} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
            <Label className="mb-1 block text-slate-700">{field.label}</Label>
            <FieldInput field={field} value={values[field.name]} onChange={(value) => setValues({ ...values, [field.name]: value })} />
          </div>
        ))}
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <Button className="mt-4" disabled={isSaving}>
        {isSaving ? 'Saving...' : submitLabel}
      </Button>
    </form>
  );
}

export function ResourcePage({
  title,
  description,
  filters = [],
  columns,
  formFields = [],
  load,
  create,
  update,
  remove,
  detailBasePath,
  actions = [],
}: {
  title: string;
  description?: string;
  filters?: FieldConfig[];
  columns: ColumnConfig[];
  formFields?: FieldConfig[];
  load: (query?: Record<string, any>) => Promise<any>;
  create?: (payload: Record<string, any>) => Promise<any>;
  update?: (id: string | number, payload: Record<string, any>) => Promise<any>;
  remove?: (id: string | number) => Promise<any>;
  detailBasePath?: string;
  actions?: RowAction[];
}) {
  const [filterValues, setFilterValues] = useState<Record<string, any>>({});
  const [records, setRecords] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setRecords(asArray(await load(filterValues)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  }, [filterValues, load]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const editValues = useMemo(() => {
    if (!editing) return undefined;
    return formFields.reduce((values, field) => {
      values[field.name] = editing[field.name] ?? '';
      return values;
    }, {} as Record<string, any>);
  }, [editing, formFields]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>

      {filters.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="grid gap-3 md:grid-cols-4">
            {filters.map((field) => (
              <div key={field.name}>
                <Label className="mb-1 block text-slate-700">{field.label}</Label>
                <FieldInput
                  field={field}
                  value={filterValues[field.name]}
                  onChange={(value) => setFilterValues({ ...filterValues, [field.name]: value })}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Button type="button" onClick={refresh}>
              Apply filters
            </Button>
            <Button type="button" variant="outline" onClick={() => setFilterValues({})}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {create && formFields.length > 0 && !editing && (
        <InlineForm title={`Create ${title}`} fields={formFields} submitLabel="Create" onSubmit={async (payload) => {
          await create(payload);
          await refresh();
        }} />
      )}

      {editing && update && (
        <InlineForm title={`Edit #${editing.id}`} fields={formFields} initialValues={editValues} submitLabel="Update" onSubmit={async (payload) => {
          await update(editing.id, payload);
          setEditing(null);
          await refresh();
        }} />
      )}

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-4 py-3 font-semibold">
                    {column.label}
                  </th>
                ))}
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td className="px-4 py-6 text-slate-500" colSpan={columns.length + 1}>
                    Loading...
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-slate-500" colSpan={columns.length + 1}>
                    No records found.
                  </td>
                </tr>
              )}
              {records.map((record) => (
                <tr key={record.id ?? JSON.stringify(record)} className="text-slate-700">
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3">
                      {column.render ? column.render(record) : valueAt(record, column.key)}
                    </td>
                  ))}
                  <td className="space-x-2 px-4 py-3">
                    {detailBasePath && record.id && (
                      <Link className="text-sm font-medium text-slate-900 underline" href={`${detailBasePath}/${record.id}`}>
                        Details
                      </Link>
                    )}
                    {update && <button className="text-sm font-medium text-blue-700" onClick={() => setEditing(record)}>Edit</button>}
                    {remove && record.id && (
                      <button
                        className="text-sm font-medium text-red-700"
                        onClick={async () => {
                          if (!confirm('Delete this record?')) return;
                          await remove(record.id);
                          await refresh();
                        }}
                      >
                        Delete
                      </button>
                    )}
                    {actions.map((action) => (
                      <button
                        key={action.label}
                        className="text-sm font-medium text-slate-700"
                        onClick={async () => {
                          if (action.confirm && !confirm(action.confirm)) return;
                          await action.run(record);
                          await refresh();
                        }}
                      >
                        {action.label}
                      </button>
                    ))}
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

export function ResourceDetailPage({
  title,
  load,
  fields,
  sections = [],
  children,
}: {
  title: string;
  load: () => Promise<any>;
  fields: ColumnConfig[];
  sections?: Array<{ title: string; load: () => Promise<any>; columns: ColumnConfig[] }>;
  children?: ReactNode;
}) {
  const [record, setRecord] = useState<any>(null);
  const [sectionData, setSectionData] = useState<Record<string, any[]>>({});
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      setIsLoading(true);
      setError('');
      try {
        setRecord(firstRecord(await load()));
        const loadedSections: Record<string, any[]> = {};
        for (const section of sections) {
          loadedSections[section.title] = asArray(await section.load());
        }
        setSectionData(loadedSections);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load detail');
      } finally {
        setIsLoading(false);
      }
    };
    run();
  }, []);

  if (isLoading) return <p className="text-slate-600">Loading...</p>;
  if (error) return <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <Link href=".." className="text-sm text-slate-600 underline">Back</Link>
      </div>
      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <p className="text-xs uppercase text-slate-500">{field.label}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{field.render ? field.render(record) : valueAt(record, field.key)}</p>
          </div>
        ))}
      </div>
      {children}
      {sections.map((section) => (
        <div key={section.title} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">{section.title}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {section.columns.map((column) => (
                    <th key={column.key} className="px-4 py-3">{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(sectionData[section.title] || []).map((row, index) => (
                  <tr key={row.id ?? index}>
                    {section.columns.map((column) => (
                      <td key={column.key} className="px-4 py-3 text-slate-700">
                        {column.render ? column.render(row) : valueAt(row, column.key)}
                      </td>
                    ))}
                  </tr>
                ))}
                {(sectionData[section.title] || []).length === 0 && (
                  <tr>
                    <td colSpan={section.columns.length} className="px-4 py-6 text-slate-500">No records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
