import { createFileRoute, Link } from "@tanstack/react-router";
import { FormEvent, useEffect, useState } from "react";
import { ApiError, permissionsApi, rolesApi } from "@/lib/api";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RolePermissionsEditor } from "@/components/role-permissions-editor";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { permissionTranslations, moduleTranslations } from "@/lib/permissions-translator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/_app/roles")({
  component: RolesPage,
});

const blankRole = {
  name: '',
  slug: '',
  description: '',
  isActive: true,
};

function RolesPage() {
  const { locale } = useI18n();
  const { hasPermission } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [roleFilters, setRoleFilters] = useState({ page: '', limit: '', sort: '', fields: '', keyword: '', isActive: '', isSystem: '' });
  const [permissionFilters, setPermissionFilters] = useState({ page: '', limit: '', sort: '', fields: '', keyword: '', module: '', isActive: '' });
  const [roleForm, setRoleForm] = useState(blankRole);
  const [editing, setEditing] = useState<any | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const canManageRoles = hasPermission("roles.manage");

  const load = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [roleData, permissionData] = await Promise.all([
        rolesApi.list(roleFilters),
        permissionsApi.list(permissionFilters),
      ]);
      setRoles(asArray(roleData));
      setPermissions(asArray(permissionData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load roles');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (role: any) => {
    setEditing(role);
    setRoleForm({
      name: role.name || '',
      slug: role.slug || '',
      description: role.description || '',
      isActive: Boolean(role.isActive),
    });
  };

  const saveRole = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      if (editing) {
        await rolesApi.update(editing.id, {
          name: roleForm.name,
          description: roleForm.description || null,
          isActive: roleForm.isActive,
        });
        setMessage('Role updated.');
      } else {
        await rolesApi.create({
          name: roleForm.name,
          slug: roleForm.slug,
          description: roleForm.description || null,
        });
        setMessage('Role created.');
      }
      setEditing(null);
      setRoleForm(blankRole);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const removeRole = async (role: any) => {
    if (!confirm(`Delete role ${role.name}?`)) return;
    setError('');
    setMessage('');
    try {
      await rolesApi.delete(role.id);
      setMessage('Role deleted.');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {locale === 'ar' ? 'الأدوار والصلاحيات' : 'Roles & Permissions'}
          </h1>
          <p className="text-sm text-slate-600">
            {locale === 'ar' ? 'إدارة المجموعات الوظيفية وتعديل صلاحيات الوصول وأقسام النظام.' : 'Manage roles and view all permission keys.'}
          </p>
        </div>
        <Button type="button" variant="outline" onClick={load}>
          {locale === 'ar' ? 'تحديث البيانات' : 'Refresh'}
        </Button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

      <Tabs defaultValue="editor" className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-3 max-w-xl bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="editor" className="rounded-lg py-2 text-sm font-medium">
            {locale === 'ar' ? 'محرر الصلاحيات' : 'Permissions Editor'}
          </TabsTrigger>
          <TabsTrigger value="roles" className="rounded-lg py-2 text-sm font-medium">
            {locale === 'ar' ? 'إدارة الأدوار' : 'Roles Management'}
          </TabsTrigger>
          <TabsTrigger value="permissions" className="rounded-lg py-2 text-sm font-medium">
            {locale === 'ar' ? 'سجل الصلاحيات' : 'Permissions Registry'}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="editor" className="space-y-6 outline-none">
          <RolePermissionsEditor />
        </TabsContent>

        <TabsContent value="roles" className="space-y-6 outline-none">
          {/* Role Filters */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-slate-100 pb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">
                {locale === 'ar' ? 'فلاتر الأدوار' : 'Role filters'}
              </h2>
            </div>
            <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
              {(['page', 'limit', 'sort', 'fields', 'keyword'] as const).map((key) => {
                const labelAr = key === 'page' ? 'الصفحة' : key === 'limit' ? 'الحد' : key === 'sort' ? 'الترتيب' : key === 'fields' ? 'الحقول' : 'كلمة البحث';
                return (
                  <div key={key}>
                    <Label className="mb-1 block text-xs font-semibold text-slate-500">{locale === 'ar' ? labelAr : key}</Label>
                    <Input className="h-9" value={roleFilters[key]} onChange={(event) => setRoleFilters({ ...roleFilters, [key]: event.target.value })} />
                  </div>
                );
              })}
              <div>
                <Label className="mb-1 block text-xs font-semibold text-slate-500">{locale === 'ar' ? 'نشط' : 'isActive'}</Label>
                <select value={roleFilters.isActive} onChange={(event) => setRoleFilters({ ...roleFilters, isActive: event.target.value })} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-slate-500">
                  <option value="">{locale === 'ar' ? 'الكل' : 'Any'}</option>
                  <option value="true">{locale === 'ar' ? 'نعم' : 'true'}</option>
                  <option value="false">{locale === 'ar' ? 'لا' : 'false'}</option>
                </select>
              </div>
              <div>
                <Label className="mb-1 block text-xs font-semibold text-slate-500">{locale === 'ar' ? 'نظامي' : 'isSystem'}</Label>
                <select value={roleFilters.isSystem} onChange={(event) => setRoleFilters({ ...roleFilters, isSystem: event.target.value })} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-slate-500">
                  <option value="">{locale === 'ar' ? 'الكل' : 'Any'}</option>
                  <option value="true">{locale === 'ar' ? 'نعم' : 'true'}</option>
                  <option value="false">{locale === 'ar' ? 'لا' : 'false'}</option>
                </select>
              </div>
              <div className="flex items-end col-span-2 lg:col-span-1">
                <Button type="button" className="w-full h-9" onClick={load}>
                  {locale === 'ar' ? 'تطبيق الفلتر' : 'Apply'}
                </Button>
              </div>
            </div>
          </section>

          {/* Form and List Side-by-Side */}
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            {canManageRoles && (
              <form onSubmit={saveRole} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="font-bold text-slate-800">
                    {editing ? (locale === 'ar' ? `تعديل دور #${editing.id}` : `Edit role #${editing.id}`) : (locale === 'ar' ? 'إنشاء دور جديد' : 'Create role')}
                  </h2>
                </div>
                <div className="space-y-3">
                  <div>
                    <Label className="mb-1 block text-slate-700">{locale === 'ar' ? 'الاسم' : 'Name'}</Label>
                    <Input value={roleForm.name} onChange={(event) => setRoleForm({ ...roleForm, name: event.target.value })} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-slate-700">{locale === 'ar' ? 'الرمز الفريد (Slug)' : 'Slug'}</Label>
                    <Input value={roleForm.slug} disabled={Boolean(editing)} onChange={(event) => setRoleForm({ ...roleForm, slug: event.target.value })} />
                  </div>
                  <div>
                    <Label className="mb-1 block text-slate-700">{locale === 'ar' ? 'الوصف' : 'Description'}</Label>
                    <Input value={roleForm.description} onChange={(event) => setRoleForm({ ...roleForm, description: event.target.value })} />
                  </div>
                  {editing && (
                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer py-1">
                      <input
                        type="checkbox"
                        checked={roleForm.isActive}
                        onChange={(event) => setRoleForm({ ...roleForm, isActive: event.target.checked })}
                      />
                      {locale === 'ar' ? 'نشط' : 'Active'}
                    </label>
                  )}
                </div>
                <div className="flex gap-2 pt-2">
                  <Button className="flex-1">{editing ? (locale === 'ar' ? 'تحديث الدور' : 'Update role') : (locale === 'ar' ? 'إنشاء دور' : 'Create role')}</Button>
                  {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setRoleForm(blankRole); }}>{locale === 'ar' ? 'إلغاء' : 'Cancel'}</Button>}
                </div>
              </form>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="font-semibold text-slate-800">
                  {locale === 'ar' ? 'قائمة الأدوار المتاحة' : 'Available Roles'}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">{locale === 'ar' ? 'المعرف' : 'ID'}</th>
                      <th className="px-4 py-3">{locale === 'ar' ? 'الاسم' : 'Name'}</th>
                      <th className="px-4 py-3">{locale === 'ar' ? 'الرمز' : 'Slug'}</th>
                      <th className="px-4 py-3">{locale === 'ar' ? 'نظامي' : 'System'}</th>
                      <th className="px-4 py-3">{locale === 'ar' ? 'نشط' : 'Active'}</th>
                      <th className="px-4 py-3">{locale === 'ar' ? 'الإجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {isLoading && <tr><td colSpan={6} className="px-4 py-6 text-slate-500 text-center">{locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}</td></tr>}
                    {!isLoading && roles.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-slate-500 text-center">{locale === 'ar' ? 'لم يتم العثور على أدوار.' : 'No roles found.'}</td></tr>}
                    {roles.map((role) => (
                      <tr key={role.id}>
                        <td className="px-4 py-3 text-slate-700">{valueAt(role, 'id')}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{valueAt(role, 'name')}</td>
                        <td className="px-4 py-3 text-slate-700">{valueAt(role, 'slug')}</td>
                        <td className="px-4 py-3 text-slate-700">{valueAt(role, 'isSystem') === 'true' || role.isSystem ? (locale === 'ar' ? 'نعم' : 'true') : (locale === 'ar' ? 'لا' : 'false')}</td>
                        <td className="px-4 py-3 text-slate-700">{valueAt(role, 'isActive') === 'true' || role.isActive ? (locale === 'ar' ? 'نعم' : 'true') : (locale === 'ar' ? 'لا' : 'false')}</td>
                        <td className="space-x-2 px-4 py-3">
                          <Link to={`/roles/${role.id}`} className="text-sm font-medium text-slate-900 underline mr-2">{locale === 'ar' ? 'الصلاحيات' : 'Permissions'}</Link>
                          {canManageRoles && <button className="text-sm font-medium text-blue-700 mr-2 cursor-pointer" onClick={() => startEdit(role)}>{locale === 'ar' ? 'تعديل' : 'Edit'}</button>}
                          {canManageRoles && <button className="text-sm font-medium text-red-700 disabled:text-slate-400 cursor-pointer" disabled={role.isSystem} onClick={() => removeRole(role)}>{locale === 'ar' ? 'حذف' : 'Delete'}</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="permissions" className="space-y-6 outline-none">
          {/* Permission Filters */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-slate-100 pb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-800">
                {locale === 'ar' ? 'فلاتر الصلاحيات' : 'Permission filters'}
              </h2>
            </div>
            <div className="grid gap-3 grid-cols-2 lg:grid-cols-5">
              {(['page', 'limit', 'sort', 'fields', 'keyword', 'module'] as const).map((key) => {
                const labelAr = key === 'page' ? 'الصفحة' : key === 'limit' ? 'الحد' : key === 'sort' ? 'الترتيب' : key === 'fields' ? 'الحقول' : key === 'module' ? 'القسم' : 'كلمة البحث';
                return (
                  <div key={key}>
                    <Label className="mb-1 block text-xs font-semibold text-slate-500">{locale === 'ar' ? labelAr : key}</Label>
                    <Input className="h-9" value={permissionFilters[key]} onChange={(event) => setPermissionFilters({ ...permissionFilters, [key]: event.target.value })} />
                  </div>
                );
              })}
              <div>
                <Label className="mb-1 block text-xs font-semibold text-slate-500">{locale === 'ar' ? 'نشط' : 'isActive'}</Label>
                <select value={permissionFilters.isActive} onChange={(event) => setPermissionFilters({ ...permissionFilters, isActive: event.target.value })} className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-slate-500">
                  <option value="">{locale === 'ar' ? 'الكل' : 'Any'}</option>
                  <option value="true">{locale === 'ar' ? 'نعم' : 'true'}</option>
                  <option value="false">{locale === 'ar' ? 'لا' : 'false'}</option>
                </select>
              </div>
              <div className="flex items-end col-span-2 lg:col-span-1">
                <Button type="button" className="w-full h-9" onClick={load}>
                  {locale === 'ar' ? 'تطبيق الفلتر' : 'Apply'}
                </Button>
              </div>
            </div>
          </section>

          {/* Permissions Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="font-semibold text-slate-800">
                {locale === 'ar' ? 'صلاحيات النظام الكاملة' : 'Permissions Registry'}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">{locale === 'ar' ? 'المعرف' : 'ID'}</th>
                    <th className="px-4 py-3">{locale === 'ar' ? 'مفتاح الصلاحية' : 'Key'}</th>
                    <th className="px-4 py-3">{locale === 'ar' ? 'القسم' : 'Module'}</th>
                    <th className="px-4 py-3">{locale === 'ar' ? 'الوصف' : 'Description'}</th>
                    <th className="px-4 py-3">{locale === 'ar' ? 'نشط' : 'Active'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {permissions.map((permission) => {
                    const trans = permissionTranslations[permission.key];
                    const keyLabel = locale === 'ar' ? (trans?.label || permission.key) : permission.key;
                    const descLabel = locale === 'ar' ? (trans?.desc || permission.description) : permission.description;
                    const moduleLabel = locale === 'ar' ? (moduleTranslations[permission.module] || permission.module) : permission.module;

                    return (
                      <tr key={permission.id}>
                        <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'id')}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-900">{keyLabel}</td>
                        <td className="px-4 py-3 text-slate-700">{moduleLabel}</td>
                        <td className="px-4 py-3 text-slate-700">{descLabel}</td>
                        <td className="px-4 py-3 text-slate-700">{valueAt(permission, 'isActive') === 'true' || permission.isActive ? (locale === 'ar' ? 'نعم' : 'true') : (locale === 'ar' ? 'لا' : 'false')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
