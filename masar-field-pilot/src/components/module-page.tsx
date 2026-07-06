import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Check, ChevronsUpDown, Filter, RotateCcw, Search, MapPin, MoreHorizontal, Eye, Edit2, Trash2 } from 'lucide-react';
import { ApiError, branchesApi, rolesApi, tasksApi, usersApi, vehiclesApi } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LocationPicker } from '@/components/location-picker';

export type FieldConfig = {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime-local' | 'textarea' | 'select' | 'checkbox';
  options?: any[];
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

export type LookupOption = {
  value: string | number;
  label: string;
  meta?: string;
};

type LookupConfig = {
  placeholder: string;
  load: (keyword: string) => Promise<LookupOption[]>;
};

const arrayKeys = [
  'items',
  'users',
  'roles',
  'permissions',
  'branches',
  'tasks',
  'orders',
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
  for (const key of ['user', 'role', 'branch', 'task', 'order', 'asset', 'vehicle', 'fuelLog', 'organization', 'notification']) {
    if (payload[key]) return payload[key];
  }
  return payload;
};

export const valueAt = (record: any, key: string, translate: (value: string) => string = (value) => value) => {
  const value = key.split('.').reduce((acc, part) => acc?.[part], record);
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'boolean') return translate(value ? 'Yes' : 'No');
  if (typeof value === 'object') return value.name || value.title || value.slug || value.id || JSON.stringify(value);
  return translate(String(value));
};

const lookupQuery = (keyword: string) => ({
  page: 1,
  limit: 30,
  keyword,
});

const formatUserOption = (user: any): LookupOption => ({
  value: user.id,
  label: user.name || user.email || user.phone || `#${user.id}`,
  meta: [user.email, user.phone, user.roleName || user.role, user.branchName].filter(Boolean).join(' · '),
});

const formatBranchOption = (branch: any): LookupOption => ({
  value: branch.id,
  label: branch.name || branch.code || `#${branch.id}`,
  meta: [branch.code, branch.city, branch.status].filter(Boolean).join(' · '),
});

const formatRoleOption = (role: any): LookupOption => ({
  value: role.id,
  label: role.name || role.slug || `#${role.id}`,
  meta: [role.slug, role.description].filter(Boolean).join(' · '),
});

const formatVehicleOption = (vehicle: any): LookupOption => ({
  value: vehicle.id,
  label: vehicle.plateNumber || vehicle.plate || `#${vehicle.id}`,
  meta: [vehicle.brand, vehicle.model, vehicle.status].filter(Boolean).join(' · '),
});

const formatTaskOption = (task: any): LookupOption => ({
  value: task.id,
  label: task.title || `#${task.id}`,
  meta: [task.status, task.priority].filter(Boolean).join(' · '),
});

const getLookupConfig = (field: FieldConfig, translate: (value: string) => string): LookupConfig | null => {
  if (!field.name.endsWith('Id')) return null;

  const loaders: Record<string, LookupConfig> = {
    branchId: {
      placeholder: translate('Search branches'),
      load: async (keyword) => asArray(await branchesApi.list(lookupQuery(keyword))).map(formatBranchOption),
    },
    roleId: {
      placeholder: translate('Search roles'),
      load: async (keyword) => asArray(await rolesApi.list(lookupQuery(keyword))).map(formatRoleOption),
    },
    vehicleId: {
      placeholder: translate('Search vehicles'),
      load: async (keyword) => asArray(await vehiclesApi.list(lookupQuery(keyword))).map(formatVehicleOption),
    },
    taskId: {
      placeholder: translate('Search tasks'),
      load: async (keyword) => asArray(await tasksApi.list(lookupQuery(keyword))).map(formatTaskOption),
    },
  };

  if (loaders[field.name]) return loaders[field.name];

  if (['userId', 'assignedToId', 'assignedById', 'receiverId', 'senderId', 'supervisorId', 'delegateId'].includes(field.name)) {
    return {
      placeholder: translate('Search users'),
      load: async (keyword) => asArray(await usersApi.list(lookupQuery(keyword))).map(formatUserOption),
    };
  }

  return null;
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
    
    // Support file fields
    if (values[`${field.name}File`]) {
      payload[`${field.name}File`] = values[`${field.name}File`];
    }
    return payload;
  }, {} as Record<string, any>);
};

function ImageUploadOrUrl({
  value,
  onChange,
}: {
  value: any;
  onChange: (value: any, file?: File) => void;
}) {
  const { tr, locale } = useI18n();
  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [url, setUrl] = useState(typeof value === 'string' ? value : '');
  const [fileName, setFileName] = useState('');

  return (
    <div className="space-y-2">
      <div className="flex gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode('url');
            onChange(url);
          }}
          className={`px-3 py-1.5 rounded-lg border text-xs transition duration-200 ${
            mode === 'url'
              ? 'bg-blue-50 border-blue-200 text-blue-600 font-bold'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {locale === 'ar' ? 'رابط صورة (URL)' : 'Image URL'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('file');
            onChange('', undefined);
            setFileName('');
          }}
          className={`px-3 py-1.5 rounded-lg border text-xs transition duration-200 ${
            mode === 'file'
              ? 'bg-blue-50 border-blue-200 text-blue-600 font-bold'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {locale === 'ar' ? 'تحميل من الجهاز' : 'Upload from Device'}
        </button>
      </div>

      {mode === 'url' ? (
        <Input
          value={url}
          type="text"
          placeholder="https://example.com/image.png"
          onChange={(e) => {
            setUrl(e.target.value);
            onChange(e.target.value);
          }}
        />
      ) : (
        <div className="flex items-center gap-2">
          <label className="flex h-9 cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus:outline-none">
            {locale === 'ar' ? 'اختر ملف' : 'Choose File'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setFileName(file.name);
                  onChange(file.name, file);
                }
              }}
            />
          </label>
          {fileName && <span className="text-xs text-slate-500 truncate max-w-[200px]">{fileName}</span>}
        </div>
      )}
    </div>
  );
}

function PasswordInput({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: any;
  onChange: (value: any) => void;
}) {
  const { tr, locale } = useI18n();

  const generatePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let pass = "";
    for (let i = 0; i < 12; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    onChange(pass);
  };

  return (
    <div className="flex gap-2">
      <Input
        value={value || ''}
        type="text"
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder ? tr(field.placeholder) : undefined}
        className="flex-1"
      />
      <Button
        type="button"
        variant="outline"
        onClick={generatePassword}
        className="shrink-0 h-9 px-3 text-xs bg-slate-50 hover:bg-slate-100 border-slate-300"
      >
        {locale === 'ar' ? 'توليد كلمة سر' : 'Generate Password'}
      </Button>
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: any;
  onChange: (value: any, file?: File) => void;
}) {
  const { t, tr } = useI18n();

  if (field.type === 'select') {
    return (
      <select
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      >
        <option value="">{t('common.any')}</option>
        {field.options?.map((option: any) => {
          const val = typeof option === 'object' && option ? option.value : option;
          const lbl = typeof option === 'object' && option ? option.label : option;
          return (
            <option key={val} value={val}>
              {tr(lbl)}
            </option>
          );
        })}
      </select>
    );
  }

  const lookupConfig = getLookupConfig(field, tr);

  if (lookupConfig) {
    return (
      <SearchableLookup
        value={value}
        placeholder={lookupConfig.placeholder}
        load={lookupConfig.load}
        onChange={onChange}
      />
    );
  }

  if (field.name === 'password') {
    return <PasswordInput field={field} value={value} onChange={onChange} />;
  }

  if (field.name === 'profileImage') {
    return <ImageUploadOrUrl value={value} onChange={onChange} />;
  }

  if (field.type === 'textarea') {
    return (
      <textarea
        value={value || ''}
        onChange={(event) => onChange(event.target.value)}
        placeholder={field.placeholder ? tr(field.placeholder) : undefined}
        className="min-h-[96px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      />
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
      placeholder={field.placeholder ? tr(field.placeholder) : undefined}
    />
  );
}

export function SearchableLookup({
  value,
  placeholder,
  load,
  onChange,
}: {
  value: any;
  placeholder: string;
  load: (keyword: string) => Promise<LookupOption[]>;
  onChange: (value: any) => void;
}) {
  const { t, tr } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<LookupOption[]>([]);
  const selected = options.find((option) => String(option.value) === String(value));

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        const nextOptions = await load(search);
        if (!cancelled) setOptions(nextOptions);
      } catch {
        if (!cancelled) setOptions([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [load, search]);

  return (
    <div className="relative">
      <div className="relative">
        <Input
          value={isOpen ? search : selected?.label || (value ? `#${value}` : '')}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setSearch('');
          }}
          onChange={(event) => {
            setSearch(event.target.value);
            setIsOpen(true);
            if (!event.target.value) onChange('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsOpen(false);
          }}
          className="pr-9"
        />
        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>

      {isOpen && (
        <div className="absolute z-40 mt-1 max-h-72 w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="max-h-72 overflow-y-auto py-1">
            {isLoading && <div className="px-3 py-3 text-sm text-slate-500">{t('common.loading')}</div>}
            {!isLoading && options.length === 0 && (
              <div className="px-3 py-3 text-sm text-slate-500">{t('common.noRecords')}</div>
            )}
            {!isLoading &&
              options.map((option) => {
                const isSelected = String(option.value) === String(value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(option.value);
                      setSearch(option.label);
                      setIsOpen(false);
                    }}
                  >
                    <span className="mt-0.5 grid h-4 w-4 place-items-center text-blue-600">
                      {isSelected && <Check className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-900">{tr(option.label)}</span>
                      {option.meta && <span className="block truncate text-xs text-slate-500">{tr(option.meta)}</span>}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}

function InlineForm({
  title,
  fields,
  initialValues,
  submitLabel,
  onSubmit,
  onSuccess,
  variant = 'panel',
}: {
  title: string;
  fields: FieldConfig[];
  initialValues?: Record<string, any>;
  submitLabel: string;
  onSubmit: (payload: Record<string, any>) => Promise<void>;
  onSuccess?: () => void;
  variant?: 'panel' | 'plain';
}) {
  const { t, tr, locale } = useI18n();
  const [values, setValues] = useState<Record<string, any>>(initialValues || {});
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);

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
      onSuccess?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.requestFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const hasCoordinates = fields.some((f) => f.name === 'latitude') && fields.some((f) => f.name === 'longitude');
  const filteredFields = hasCoordinates
    ? fields.filter((f) => f.name !== 'latitude' && f.name !== 'longitude')
    : fields;

  return (
    <form onSubmit={submit} className={variant === 'panel' ? 'rounded-lg border border-slate-200 bg-white p-4' : ''}>
      {variant === 'panel' && <h2 className="mb-4 text-base font-semibold text-slate-900">{tr(title)}</h2>}
      <div className="grid gap-3 md:grid-cols-2">
        {filteredFields.map((field) => (
          <div key={field.name} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
            <Label className="mb-1 block text-slate-700">{tr(field.label)}</Label>
            <FieldInput
              field={field}
              value={values[field.name]}
              onChange={(value, file) => {
                const nextValues = { ...values, [field.name]: value };
                if (file) {
                  nextValues[`${field.name}File`] = file;
                } else if (file === null) {
                  delete nextValues[`${field.name}File`];
                }
                setValues(nextValues);
              }}
            />
          </div>
        ))}
      </div>

      {hasCoordinates && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                {locale === 'ar' ? 'موقع الخريطة' : 'Map Location'}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {locale === 'ar' ? 'حدد إحداثيات الموقع مباشرة من الخريطة' : 'Set the coordinates directly from the map'}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsMapOpen(true)}
              className="gap-1.5 h-9"
            >
              <MapPin className="h-4 w-4 text-blue-600" />
              {locale === 'ar' ? 'اختر الموقع على الخريطة' : 'Choose on Map'}
            </Button>
          </div>

          {(values.latitude || values.longitude) ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-slate-600 border-t border-slate-200/60 pt-3">
              <div>
                <span className="font-medium text-slate-500">{locale === 'ar' ? 'خط العرض: ' : 'Latitude: '}</span>
                <span className="font-semibold text-slate-800">{values.latitude}</span>
              </div>
              <div>
                <span className="font-medium text-slate-500">{locale === 'ar' ? 'خط الطول: ' : 'Longitude: '}</span>
                <span className="font-semibold text-slate-800">{values.longitude}</span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-amber-600 italic font-medium border-t border-slate-200/60 pt-3">
              {locale === 'ar' ? 'لم يتم تحديد موقع على الخريطة بعد' : 'No map location selected yet'}
            </p>
          )}

          <LocationPicker
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            initialLat={values.latitude ? Number(values.latitude) : undefined}
            initialLng={values.longitude ? Number(values.longitude) : undefined}
            onConfirm={(lat, lng, addr) => {
              const updatedValues: Record<string, any> = { ...values, latitude: lat, longitude: lng };
              
              if (fields.some(f => f.name === 'address')) {
                updatedValues.address = addr;
              } else if (fields.some(f => f.name === 'locationAddress')) {
                updatedValues.locationAddress = addr;
              }
              
              setValues(updatedValues);
            }}
          />
        </div>
      )}

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      <Button className="mt-4" disabled={isSaving}>
        {isSaving ? t('common.saving') : tr(submitLabel)}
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
  refreshEvents = [],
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
  refreshEvents?: string[];
}) {
  const { t, tr, locale } = useI18n();
  const [createdCredentials, setCreatedCredentials] = useState<{ email?: string; password?: string; name: string } | null>(null);
  const [viewingRecord, setViewingRecord] = useState<any | null>(null);
  const [filterValues, setFilterValues] = useState<Record<string, any>>({});
  const [records, setRecords] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await load(filterValues);
      const rows = asArray(res);
      setRecords(rows);

      let count = rows.length;
      const meta = (res as any)?._meta;
      if (meta && typeof meta === 'object') {
        if (typeof meta.totalItems === 'number') {
          count = meta.totalItems;
        } else if (typeof meta.total === 'number') {
          count = meta.total;
        } else if (typeof meta.count === 'number') {
          count = meta.count;
        }
      } else if (res && typeof res === 'object') {
        if (typeof (res as any).total === 'number') {
          count = (res as any).total;
        } else if (typeof (res as any).totalItems === 'number') {
          count = (res as any).totalItems;
        }
      }
      setTotalCount(count);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [filterValues, load]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!refreshEvents.length || typeof window === 'undefined') return undefined;

    refreshEvents.forEach((eventName) => window.addEventListener(eventName, refresh));

    return () => {
      refreshEvents.forEach((eventName) => window.removeEventListener(eventName, refresh));
    };
  }, [refresh, refreshEvents]);

  const editValues = useMemo(() => {
    if (!editing) return undefined;
    return formFields.reduce((values, field) => {
      values[field.name] = editing[field.name] ?? '';
      return values;
    }, {} as Record<string, any>);
  }, [editing, formFields]);

  const extraFilters = useMemo(() => {
    return filters.filter(f => !['page', 'limit', 'keyword', 'sort', 'fields'].includes(f.name));
  }, [filters]);

  const hasExtraFilters = extraFilters.length > 0;
  const hasSortFilter = filters.some(f => f.name === 'sort');

  const currentPage = Number(filterValues.page || 1);
  const currentLimit = Number(filterValues.limit || 20);
  const totalPages = Math.ceil(totalCount / currentLimit);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{tr(title)}</h1>
          {description && <p className="mt-1 text-sm text-slate-600">{tr(description)}</p>}
        </div>
        {create && formFields.length > 0 && !editing && (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            {tr('Add')} {tr(title)}
          </Button>
        )}
      </div>

      {filters.length > 0 && (
        <div className="space-y-3">
          {/* Top Search & Controls Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white p-4 border border-slate-200 rounded-lg shadow-sm">
            {/* Keyword Search Field */}
            <div className="relative flex-1 max-w-md">
              <Search className={`absolute ${locale === 'ar' ? 'right-3' : 'left-3'} top-2.5 h-4 w-4 text-slate-400`} />
              <Input
                value={filterValues.keyword || ''}
                onChange={(e) => setFilterValues({ ...filterValues, keyword: e.target.value, page: 1 })}
                placeholder={locale === 'ar' ? 'البحث بالكلمة المفتاحية...' : 'Search by keyword...'}
                className={locale === 'ar' ? 'pr-9 pl-4' : 'pl-9 pr-4'}
              />
            </div>

            {/* Controls: Sort and Extra Filter Panel Toggler */}
            <div className="flex flex-wrap items-center gap-2">
              {hasSortFilter && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-medium hidden md:inline">
                    {locale === 'ar' ? 'ترتيب حسب:' : 'Sort by:'}
                  </span>
                  <select
                    value={filterValues.sort || ''}
                    onChange={(e) => setFilterValues({ ...filterValues, sort: e.target.value, page: 1 })}
                    className="h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-primary cursor-pointer min-w-[140px]"
                  >
                    <option value="">{locale === 'ar' ? 'الترتيب الافتراضي' : 'Default Sorting'}</option>
                    <option value="createdAt">{locale === 'ar' ? 'الأحدث أولاً' : 'Newest First'}</option>
                    <option value="-createdAt">{locale === 'ar' ? 'الأقدم أولاً' : 'Oldest First'}</option>
                    <option value="name">{locale === 'ar' ? 'الاسم (أ-ي)' : 'Name (A-Z)'}</option>
                    <option value="-name">{locale === 'ar' ? 'الاسم (ي-أ)' : 'Name (Z-A)'}</option>
                  </select>
                </div>
              )}

              {hasExtraFilters && (
                <Button
                  type="button"
                  variant={isFilterPanelOpen ? "default" : "outline"}
                  onClick={() => setIsFilterPanelOpen(!isFilterPanelOpen)}
                  className="flex items-center gap-2 text-sm"
                >
                  <Filter className="h-4 w-4" />
                  <span>{locale === 'ar' ? 'تصفية متقدمة' : 'Advanced Filters'}</span>
                </Button>
              )}

              {Object.keys(filterValues).some(k => filterValues[k] !== undefined && filterValues[k] !== '' && k !== 'limit') && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFilterValues({ limit: currentLimit })}
                  className="text-slate-500 hover:text-slate-700 px-2"
                >
                  <RotateCcw className="h-4 w-4 mr-1 ml-1" />
                  <span>{locale === 'ar' ? 'إعادة ضبط' : 'Reset'}</span>
                </Button>
              )}
            </div>
          </div>

          {/* Collapsable Filter Panel */}
          {isFilterPanelOpen && hasExtraFilters && (
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white p-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {extraFilters.map((field) => (
                  <div key={field.name}>
                    <Label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">{tr(field.label)}</Label>
                    <FieldInput
                      field={field}
                      value={filterValues[field.name]}
                      onChange={(value) => setFilterValues({ ...filterValues, [field.name]: value, page: 1 })}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const cleared = { ...filterValues };
                    extraFilters.forEach((f) => delete cleared[f.name]);
                    cleared.page = 1;
                    setFilterValues(cleared);
                  }}
                >
                  {locale === 'ar' ? 'مسح الفلاتر' : 'Clear Filters'}
                </Button>
                <Button type="button" size="sm" onClick={refresh}>
                  {locale === 'ar' ? 'تطبيق الفلاتر' : 'Apply Filters'}
                </Button>
              </div>
            </section>
          )}
        </div>
      )}

      {create && formFields.length > 0 && (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                {tr('Add')} {tr(title)}
              </DialogTitle>
              {description && <DialogDescription>{tr(description)}</DialogDescription>}
            </DialogHeader>
            <InlineForm
              title={`${tr('Add')} ${tr(title)}`}
              fields={formFields}
              submitLabel={t('common.create')}
              variant="plain"
              initialValues={formFields.reduce((acc, field) => {
                if (field.name === 'status') acc[field.name] = 'active';
                if (field.name === 'isActive') acc[field.name] = true;
                if (field.name === 'isBlocked') acc[field.name] = false;
                return acc;
              }, {} as Record<string, any>)}
              onSubmit={async (payload) => {
                await create(payload);
                await refresh();
                if (payload.password) {
                  setCreatedCredentials({
                    email: payload.email || '',
                    password: payload.password,
                    name: payload.name || '',
                  });
                }
              }}
              onSuccess={() => setCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {createdCredentials && (
        <Dialog open={true} onOpenChange={() => setCreatedCredentials(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-center text-green-600 font-bold flex flex-col items-center gap-2">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-green-50 text-green-600">
                  <Check className="h-6 w-6" />
                </span>
                {locale === 'ar' ? 'تم إنشاء الحساب بنجاح!' : 'Account Created Successfully!'}
              </DialogTitle>
              <DialogDescription className="text-center">
                {locale === 'ar' 
                  ? 'يرجى نسخ بيانات الدخول التالية وإرسالها للمستخدم الجديد. سيُطلب منه تغيير كلمة المرور عند تسجيل الدخول لأول مرة.'
                  : 'Please copy the login credentials below and send them to the new user. They will be prompted to change their password upon their first login.'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 border rounded-lg p-4 bg-slate-50/50 mt-2">
              <div>
                <Label className="text-slate-500 text-xs">{locale === 'ar' ? 'الاسم' : 'Name'}</Label>
                <p className="text-sm font-semibold text-slate-800">{createdCredentials.name}</p>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <Label className="text-slate-500 text-xs">{locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}</Label>
                <p className="text-sm font-mono font-semibold text-slate-800 select-all">{createdCredentials.email}</p>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <Label className="text-slate-500 text-xs">{locale === 'ar' ? 'كلمة المرور المؤقتة' : 'Temporary Password'}</Label>
                <p className="text-sm font-mono font-semibold text-slate-800 select-all bg-yellow-50 px-2.5 py-1.5 rounded border border-yellow-100 inline-block">{createdCredentials.password}</p>
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-4">
              <Button
                type="button"
                onClick={() => {
                  const text = `Name: ${createdCredentials.name}\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`;
                  navigator.clipboard.writeText(text);
                  alert(locale === 'ar' ? 'تم النسخ إلى الحافظة' : 'Copied to clipboard');
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {locale === 'ar' ? 'نسخ البيانات بالكامل' : 'Copy All Credentials'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreatedCredentials(null)}
              >
                {locale === 'ar' ? 'إغلاق' : 'Close'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {editing && update && (
        <Dialog open={true} onOpenChange={(open) => { if (!open) setEditing(null); }}>
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-4xl">
            <DialogHeader>
              <DialogTitle>
                {t('common.edit')} #{editing.id}
              </DialogTitle>
            </DialogHeader>
            <InlineForm
              title={`${t('common.edit')} #${editing.id}`}
              fields={formFields}
              initialValues={editValues}
              submitLabel={t('common.update')}
              variant="plain"
              onSubmit={async (payload) => {
                await update(editing.id, payload);
                setEditing(null);
                await refresh();
              }}
              onSuccess={() => setEditing(null)}
            />
          </DialogContent>
        </Dialog>
      )}

      {viewingRecord && (
        <Dialog open={true} onOpenChange={(open) => { if (!open) setViewingRecord(null); }}>
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {locale === 'ar' ? 'تفاصيل السجل' : 'Record Details'} #{viewingRecord.id}
              </DialogTitle>
            </DialogHeader>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {columns.map((col) => (
                <div key={col.key} className="border-b border-slate-100 pb-2">
                  <span className="text-xs uppercase text-slate-500 font-semibold block">{tr(col.label)}</span>
                  <span className="text-sm text-slate-800 font-medium mt-1 block">
                    {col.render ? col.render(viewingRecord) : valueAt(viewingRecord, col.key, tr)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-4">
              <Button type="button" onClick={() => setViewingRecord(null)}>
                {locale === 'ar' ? 'إغلاق' : 'Close'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-4 py-3 font-semibold text-start">
                    {tr(column.label)}
                  </th>
                ))}
                <th className="px-4 py-3 font-semibold text-start">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td className="px-4 py-6 text-slate-500 text-start" colSpan={columns.length + 1}>
                    {t('common.loadingRows')}
                  </td>
                </tr>
              )}
              {!isLoading && records.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-slate-500 text-start" colSpan={columns.length + 1}>
                    {t('common.noRecords')}
                  </td>
                </tr>
              )}
              {records.map((record) => (
                <tr key={record.id ?? JSON.stringify(record)} className="text-slate-700 hover:bg-slate-50/50 transition">
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3 text-start whitespace-nowrap">
                      {column.render ? column.render(record) : valueAt(record, column.key, tr)}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-start whitespace-nowrap">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-slate-100 rounded-md">
                          <MoreHorizontal className="h-4 w-4 text-slate-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align={locale === 'ar' ? 'start' : 'end'} className="w-48 bg-white border border-slate-200 shadow-lg rounded-lg">
                        <DropdownMenuLabel className="text-xs font-semibold text-slate-500 px-3 py-2">
                          {locale === 'ar' ? 'الخيارات المتاحة' : 'Available Options'}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator className="bg-slate-100" />
                        
                        <DropdownMenuItem
                          onClick={() => setViewingRecord(record)}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded cursor-pointer"
                        >
                          <Eye className="h-4 w-4 text-slate-400" />
                          <span>{t('common.details')}</span>
                        </DropdownMenuItem>



                        {update && (
                          <DropdownMenuItem
                            onClick={() => setEditing(record)}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4 text-slate-400" />
                            <span>{t('common.edit')}</span>
                          </DropdownMenuItem>
                        )}

                        {actions.map((action) => (
                          <DropdownMenuItem
                            key={action.label}
                            onClick={async () => {
                              if (action.confirm && !confirm(tr(action.confirm))) return;
                              await action.run(record);
                              await refresh();
                            }}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded cursor-pointer"
                          >
                            <span>{tr(action.label)}</span>
                          </DropdownMenuItem>
                        ))}

                        {remove && record.id && (
                          <>
                            <DropdownMenuSeparator className="bg-slate-100" />
                            <DropdownMenuItem
                              className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 focus:text-red-700 focus:bg-red-50 rounded cursor-pointer font-medium"
                              onClick={async () => {
                                if (!confirm(t('common.deleteConfirm'))) return;
                                await remove(record.id);
                                await refresh();
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-red-400" />
                              <span>{t('common.delete')}</span>
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Section */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row rounded-b-lg">
          <div className="text-xs text-slate-500 font-medium">
            {locale === 'ar'
              ? `عرض ${(currentPage - 1) * currentLimit + 1} - ${Math.min(currentPage * currentLimit, totalCount)} من أصل ${totalCount} سجل`
              : `Showing ${(currentPage - 1) * currentLimit + 1} - ${Math.min(currentPage * currentLimit, totalCount)} of ${totalCount} records`}
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">{locale === 'ar' ? 'الحد لكل صفحة:' : 'Limit:'}</span>
              <select
                value={currentLimit}
                onChange={(e) => setFilterValues({ ...filterValues, limit: Number(e.target.value), page: 1 })}
                className="h-8 rounded border border-slate-200 bg-white px-2 text-xs outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setFilterValues({ ...filterValues, page: currentPage - 1 })}
                className="h-8 w-8 p-0"
              >
                {locale === 'ar' ? '>' : '<'}
              </Button>
              
              {Array.from({ length: Math.max(1, Math.min(5, totalPages)) }, (_, i) => {
                let pageNum = i + 1;
                if (totalPages > 5) {
                  if (currentPage > 3) {
                    pageNum = currentPage - 3 + i;
                  }
                  if (pageNum + (4 - i) > totalPages) {
                    pageNum = totalPages - 4 + i;
                  }
                }
                if (pageNum <= 0 || pageNum > totalPages) return null;
                
                return (
                  <Button
                    key={pageNum}
                    type="button"
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterValues({ ...filterValues, page: pageNum })}
                    className="h-8 w-8 p-0 text-xs font-semibold"
                  >
                    {pageNum}
                  </Button>
                );
              })}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= Math.max(1, totalPages)}
                onClick={() => setFilterValues({ ...filterValues, page: currentPage + 1 })}
                className="h-8 w-8 p-0"
              >
                {locale === 'ar' ? '<' : '>'}
              </Button>
            </div>
          </div>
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
  const { t, tr } = useI18n();
  const [record, setRecord] = useState<any>(null);
  const [sectionData, setSectionData] = useState<Record<string, any[]>>({});
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchDetail = useCallback(async () => {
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
      setError(err instanceof ApiError ? err.message : t('common.detailFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [load, sections]);

  useEffect(() => {
    fetchDetail();
  }, []);

  if (isLoading) return <p className="text-slate-600">{t('common.loadingRows')}</p>;
  if (error) return <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{tr(title)}</h1>
        <Link to=".." className="text-sm text-slate-600 underline">{t('common.back')}</Link>
      </div>
      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <p className="text-xs uppercase text-slate-500">{tr(field.label)}</p>
            <p className="mt-1 text-sm font-medium text-slate-900">{field.render ? field.render(record) : valueAt(record, field.key, tr)}</p>
          </div>
        ))}
      </div>
      {children}
      {sections.map((section) => (
        <div key={section.title} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">{tr(section.title)}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {section.columns.map((column) => (
                    <th key={column.key} className="px-4 py-3">{tr(column.label)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(sectionData[section.title] || []).map((row, index) => (
                  <tr key={row.id ?? index}>
                    {section.columns.map((column) => (
                      <td key={column.key} className="px-4 py-3 text-slate-700">
                        {column.render ? column.render(row) : valueAt(row, column.key, tr)}
                      </td>
                    ))}
                  </tr>
                ))}
                {(sectionData[section.title] || []).length === 0 && (
                  <tr>
                    <td colSpan={section.columns.length} className="px-4 py-6 text-slate-500">{t('common.noRecords')}</td>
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
