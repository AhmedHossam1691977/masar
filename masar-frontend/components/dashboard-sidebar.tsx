'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Menu, X } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: string;
  permissions?: string[];
  section: 'overview' | 'operations' | 'fleet' | 'inventory' | 'organization' | 'security' | 'account';
}

const navItems: NavItem[] = [
  // Overview
  { label: 'Dashboard', href: '/dashboard', icon: '📊', section: 'overview' },
  { label: 'Notifications', href: '/notifications', icon: '🔔', section: 'overview' },

  // Operations
  { label: 'Tasks', href: '/tasks', icon: '✓', section: 'operations', permissions: ['tasks.view'] },
  { label: 'Tracking', href: '/tracking', icon: '📍', section: 'operations', permissions: ['tracking.view', 'tracking.submit'] },
  { label: 'Chat', href: '/chat', icon: '💬', section: 'operations', permissions: ['chat.send'] },

  // Fleet
  { label: 'Vehicles', href: '/vehicles', icon: '🚗', section: 'fleet', permissions: ['vehicles.manage', 'vehicles.track'] },
  { label: 'Fuel Logs', href: '/fuel-logs', icon: '⛽', section: 'fleet', permissions: ['fuel.view', 'fuel.create'] },

  // Inventory
  { label: 'Assets', href: '/assets', icon: '📦', section: 'inventory', permissions: ['assets.view', 'assets.manage'] },

  // Organization
  { label: 'Users', href: '/users', icon: '👥', section: 'organization', permissions: ['users.view'] },
  { label: 'Branches', href: '/branches', icon: '🏢', section: 'organization', permissions: ['branches.manage'] },
  { label: 'Supervisor Delegates', href: '/supervisor-delegates', icon: '🤝', section: 'organization', permissions: ['supervisor_delegates.manage'] },
  { label: 'Organization', href: '/organization', icon: '🏛️', section: 'organization', permissions: ['organization.manage'] },

  // Security
  { label: 'Roles & Permissions', href: '/roles', icon: '🔐', section: 'security', permissions: ['roles.manage', 'permissions.manage'] },
  { label: 'Audit Logs', href: '/audit', icon: '📋', section: 'security', permissions: ['audit.view'] },

  // Account
  { label: 'Profile', href: '/profile', icon: '👤', section: 'account' },
  { label: 'Settings', href: '/settings', icon: '⚙️', section: 'account' },
];

const sections = {
  overview: 'Overview',
  operations: 'Operations',
  fleet: 'Fleet',
  inventory: 'Inventory',
  organization: 'Organization',
  security: 'Security',
  audit: 'Audit',
  account: 'Account',
};

export function DashboardSidebar() {
  const pathname = usePathname();
  const { user, hasAnyPermission, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const visibleItems = navItems.filter((item) => {
    if (item.permissions) {
      return hasAnyPermission(item.permissions);
    }
    return true;
  });

  const groupedItems = visibleItems.reduce((acc, item) => {
    if (!acc[item.section]) {
      acc[item.section] = [];
    }
    acc[item.section].push(item);
    return acc;
  }, {} as Record<string, NavItem[]>);

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  const sidebarContent = (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Masar</h1>
        <p className="text-xs text-slate-500 mt-1">Operations & Fleet</p>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          {user?.profileImage && (
            <img src={user.profileImage} alt={user.name} className="w-10 h-10 rounded-full" />
          )}
          {!user?.profileImage && (
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 text-sm font-semibold">
              {user?.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.role?.name}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-2">
        {Object.entries(sections).map(([key, label]) => {
          const items = groupedItems[key as keyof typeof sections];
          if (!items || items.length === 0) return null;

          return (
            <div key={key} className="mb-4">
              <p className="text-xs font-semibold text-slate-500 uppercase px-3 py-2 mb-2">{label}</p>
              {items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-slate-200">
        <Button
          onClick={handleLogout}
          variant="outline"
          className="w-full justify-start"
        >
          🚪 Logout
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg hover:bg-slate-100"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsOpen(false)}
          />
          {/* Drawer */}
          <div className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl overflow-y-auto">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
