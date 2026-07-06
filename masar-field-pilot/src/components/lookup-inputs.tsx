import { SearchableLookup, asArray } from '@/components/module-page';
import { branchesApi, tasksApi, usersApi, vehiclesApi, trackingApi } from '@/lib/api';

const lookupQuery = (keyword: string) => ({
  page: 1,
  limit: 30,
  keyword,
});

const formatUserOption = (user: any) => ({
  value: user.id,
  label: user.name || user.email || user.phone || `#${user.id}`,
  meta: [user.email, user.phone, user.roleName || user.role, user.branchName].filter(Boolean).join(' · '),
});

const formatBranchOption = (branch: any) => ({
  value: branch.id,
  label: branch.name || branch.code || `#${branch.id}`,
  meta: [branch.code, branch.city, branch.status].filter(Boolean).join(' · '),
});

const formatVehicleOption = (vehicle: any) => ({
  value: vehicle.id,
  label: vehicle.plateNumber || vehicle.plate || `#${vehicle.id}`,
  meta: [vehicle.brand, vehicle.model, vehicle.status].filter(Boolean).join(' · '),
});

const formatTaskOption = (task: any) => ({
  value: task.id,
  label: task.title || `#${task.id}`,
  meta: [task.status, task.priority].filter(Boolean).join(' · '),
});

const formatRouteOption = (route: any) => ({
  value: route.id,
  label: `Route #${route.id} - ${route.user?.name || 'User'}`,
  meta: [route.vehicle?.plateNumber, route.task?.title, route.status].filter(Boolean).join(' · '),
});

export function UserLookupInput({
  value,
  onChange,
  placeholder = 'Search users...',
  role,
}: {
  value: any;
  onChange: (value: any) => void;
  placeholder?: string;
  role?: string;
}) {
  return (
    <SearchableLookup
      value={value}
      placeholder={placeholder}
      load={async (keyword) => {
        const query: any = { ...lookupQuery(keyword) };
        if (role) {
          query.role = role;
        }
        return asArray(await usersApi.list(query)).map(formatUserOption);
      }}
      onChange={onChange}
    />
  );
}

export function BranchLookupInput({
  value,
  onChange,
  placeholder = 'Search branches...',
}: {
  value: any;
  onChange: (value: any) => void;
  placeholder?: string;
}) {
  return (
    <SearchableLookup
      value={value}
      placeholder={placeholder}
      load={async (keyword) => asArray(await branchesApi.list(lookupQuery(keyword))).map(formatBranchOption)}
      onChange={onChange}
    />
  );
}

export function VehicleLookupInput({
  value,
  onChange,
  placeholder = 'Search vehicles...',
}: {
  value: any;
  onChange: (value: any) => void;
  placeholder?: string;
}) {
  return (
    <SearchableLookup
      value={value}
      placeholder={placeholder}
      load={async (keyword) => asArray(await vehiclesApi.list(lookupQuery(keyword))).map(formatVehicleOption)}
      onChange={onChange}
    />
  );
}

export function TaskLookupInput({
  value,
  onChange,
  placeholder = 'Search tasks...',
}: {
  value: any;
  onChange: (value: any) => void;
  placeholder?: string;
}) {
  return (
    <SearchableLookup
      value={value}
      placeholder={placeholder}
      load={async (keyword) => asArray(await tasksApi.list(lookupQuery(keyword))).map(formatTaskOption)}
      onChange={onChange}
    />
  );
}

export function RouteLookupInput({
  value,
  onChange,
  placeholder = 'Search routes...',
}: {
  value: any;
  onChange: (value: any) => void;
  placeholder?: string;
}) {
  return (
    <SearchableLookup
      value={value}
      placeholder={placeholder}
      load={async (keyword) => asArray(await trackingApi.routeHistory(lookupQuery(keyword))).map(formatRouteOption)}
      onChange={onChange}
    />
  );
}
