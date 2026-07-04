interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  description?: string;
  trend?: 'up' | 'down' | 'neutral';
  loading?: boolean;
}

export function StatCard({
  title,
  value,
  icon,
  description,
  trend,
  loading,
}: StatCardProps) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
          {loading ? (
            <div className="h-8 w-24 bg-slate-200 rounded animate-pulse" />
          ) : (
            <p className="text-3xl font-bold text-slate-900">{value}</p>
          )}
          {description && (
            <p className="text-xs text-slate-500 mt-2">{description}</p>
          )}
        </div>
        <div className="text-3xl">{icon}</div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1 text-xs">
          <span
            className={
              trend === 'up'
                ? 'text-green-600'
                : trend === 'down'
                  ? 'text-red-600'
                  : 'text-slate-600'
            }
          >
            {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
          </span>
          <span className="text-slate-500">
            {trend === 'up'
              ? 'Increased'
              : trend === 'down'
                ? 'Decreased'
                : 'Stable'}
          </span>
        </div>
      )}
    </div>
  );
}
