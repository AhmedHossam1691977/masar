'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { StatCard } from '@/components/dashboard-stats-card';
import { dashboardApi } from '@/lib/api';

export default function DashboardPage() {
  const { user, permissions } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeTasksCount: 0,
    vehiclesInServiceCount: 0,
    pendingFuelCount: 0,
    activeAssetsCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      setError('');
      try {
        const summary = await dashboardApi.summary() as any;
        const users = summary.users || summary.userStats || {};
        const tasks = summary.tasks || summary.taskStats || {};
        const vehicles = summary.vehicles || summary.vehicleStats || {};
        const fuel = summary.fuelLogs || summary.fuel || {};
        const assets = summary.assets || summary.assetStats || {};

        setStats({
          totalUsers: users.total || users.count || 0,
          activeTasksCount: tasks.active || tasks.activeTasks || tasks.byStatus?.pending || 0,
          vehiclesInServiceCount: vehicles.byStatus?.in_use || vehicles.inService || vehicles.active || 0,
          pendingFuelCount: fuel.byApprovalStatus?.pending || fuel.pending || 0,
          activeAssetsCount: assets.byStatus?.assigned || assets.active || assets.total || 0,
        });
      } catch (err) {
        console.error('[v0] Dashboard stats error:', err);
        setError('Failed to load dashboard statistics');
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, [permissions]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Welcome, {user?.name}!
        </h1>
        <p className="text-slate-600 mt-2">
          {user?.role?.name || 'User'} • {user?.branch?.name || 'No branch assigned'}
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {permissions.includes('users.view') && (
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon="👥"
            loading={isLoading}
          />
        )}

        {permissions.includes('tasks.view') && (
          <StatCard
            title="Active Tasks"
            value={stats.activeTasksCount}
            icon="✓"
            loading={isLoading}
          />
        )}

        {(permissions.includes('vehicles.track') || permissions.includes('vehicles.manage')) && (
          <StatCard
            title="Vehicles In Service"
            value={stats.vehiclesInServiceCount}
            icon="🚗"
            loading={isLoading}
          />
        )}

        {permissions.includes('fuel.approve') && (
          <StatCard
            title="Pending Fuel Requests"
            value={stats.pendingFuelCount}
            icon="⛽"
            loading={isLoading}
          />
        )}

        {(permissions.includes('assets.view') || permissions.includes('assets.manage')) && (
          <StatCard
            title="Active Assets"
            value={stats.activeAssetsCount}
            icon="📦"
            loading={isLoading}
          />
        )}
      </div>

      {/* Welcome Message */}
      <div className="bg-gradient-to-r from-slate-50 to-slate-100 border border-slate-200 rounded-lg p-8">
        <h2 className="text-xl font-semibold text-slate-900 mb-2">
          Getting Started
        </h2>
        <p className="text-slate-600 mb-4">
          Use the sidebar navigation to access different modules. Your available options are based on your role and permissions.
        </p>
        <ul className="space-y-2 text-sm text-slate-700">
          <li>✓ View and manage tasks assigned to you or your team</li>
          <li>✓ Track real-time location and route history</li>
          <li>✓ Manage vehicles, fuel logs, and assets</li>
          <li>✓ Communicate through chat and notifications</li>
        </ul>
      </div>

      {/* Coming Soon Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">📊</div>
          <h3 className="font-semibold text-slate-900 mb-1">Analytics</h3>
          <p className="text-sm text-slate-500">Coming soon</p>
        </div>
        <div className="bg-slate-50 border border-dashed border-slate-300 rounded-lg p-6 text-center">
          <div className="text-3xl mb-2">🛠️</div>
          <h3 className="font-semibold text-slate-900 mb-1">Reports</h3>
          <p className="text-sm text-slate-500">Coming soon</p>
        </div>
      </div>
    </div>
  );
}
