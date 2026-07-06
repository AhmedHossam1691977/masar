import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ResourcePage, asArray } from "@/components/module-page";
import { usersApi, rolesApi, branchesApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/users")({
  component: UsersPage,
});

function UsersPage() {
  const { hasRole } = useAuth();
  const isSupervisor = hasRole("supervisor");
  const navigate = useNavigate();
  const { locale } = useI18n();
  const [roles, setRoles] = useState<{ value: number; label: string }[]>([]);
  const [branches, setBranches] = useState<{ value: number; label: string }[]>([]);

  useEffect(() => {
    if (isSupervisor) return;

    rolesApi.list({ limit: 100 }).then((res) => {
      setRoles(asArray(res).map((r) => ({ value: r.id, label: r.name })));
    }).catch(() => {});

    branchesApi.list({ limit: 100 }).then((res) => {
      setBranches(asArray(res).map((b) => ({ value: b.id, label: b.name })));
    }).catch(() => {});
  }, [isSupervisor]);

  return (
    <ResourcePage
      title={isSupervisor ? "Delegates" : "Users"}
      description={isSupervisor ? "View field representatives in your branch." : "Manage application users, roles, branches, and account state."}
      load={isSupervisor 
        ? (query) => usersApi.list({ ...query, role: 'representative' }) 
        : usersApi.list
      }
      create={isSupervisor ? undefined : async (payload) => {
        const { profileImageFile, ...userData } = payload;
        // Force change password on first login
        userData.forceResetPassword = true;
        
        // Create user
        const res = (await usersApi.create(userData)) as any;
        const createdUser = res.user || res;

        // Upload image file if selected
        if (profileImageFile instanceof File && createdUser?.id) {
          const formData = new FormData();
          formData.append("image", profileImageFile);
          await usersApi.uploadProfileImage(createdUser.id, formData);
        }
        return createdUser;
      }}
      update={isSupervisor ? undefined : async (id, payload) => {
        const { profileImageFile, ...userData } = payload;
        const res = (await usersApi.update(id, userData)) as any;
        const updatedUser = res.user || res;

        if (profileImageFile instanceof File) {
          const formData = new FormData();
          formData.append("image", profileImageFile);
          await usersApi.uploadProfileImage(id, formData);
        }
        return updatedUser;
      }}
      detailBasePath="/users"
      actions={isSupervisor ? [] : [
        {
          label: 'Soft delete',
          confirm: 'Soft delete this user?',
          run: (record) => usersApi.softDelete(record.id),
        },
        {
          label: 'Hard delete',
          confirm: 'Permanently delete this user?',
          run: (record) => usersApi.hardDelete(record.id),
        },
      ]}
      filters={isSupervisor ? [
        { name: 'page', label: 'Page', type: 'number' },
        { name: 'limit', label: 'Limit', type: 'number' },
        { name: 'keyword', label: 'Keyword' },
        { name: 'sort', label: 'Sort' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'suspended'] },
        { name: 'isActive', label: 'Active only', type: 'checkbox' },
      ] : [
        { name: 'page', label: 'Page', type: 'number' },
        { name: 'limit', label: 'Limit', type: 'number' },
        { name: 'keyword', label: 'Keyword' },
        { name: 'sort', label: 'Sort' },
        { name: 'fields', label: 'Fields' },
        { name: 'includeDeleted', label: 'Include deleted', type: 'checkbox' },
        { name: 'roleId', label: 'Role', type: 'select', options: roles },
        { name: 'branchId', label: 'Branch', type: 'select', options: branches },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'suspended'] },
        { name: 'isActive', label: 'Active only', type: 'checkbox' },
      ]}
      formFields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'email', label: 'Email' },
        { name: 'phone', label: 'Phone' },
        { name: 'password', label: 'Password' },
        { name: 'roleId', label: 'Role', type: 'select', options: roles },
        { name: 'branchId', label: 'Branch', type: 'select', options: branches },
        { name: 'nationalId', label: 'National ID' },
        { name: 'profileImage', label: 'Profile image URL' },
        { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'suspended'] },
        { name: 'isActive', label: 'Active', type: 'checkbox' },
        { name: 'isBlocked', label: 'Blocked', type: 'checkbox' },
      ]}
      columns={isSupervisor ? [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'roleDetails.name', label: 'Role' },
        { key: 'directBranch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
        {
          key: 'tracking_action',
          label: locale === 'ar' ? 'التتبع' : 'Tracking',
          render: (record: any) => (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                navigate({ to: "/tracking", search: { delegateId: String(record.id) } });
              }}
              className="text-blue-600 hover:text-blue-700 border-blue-200 hover:bg-blue-50 font-semibold"
            >
              {locale === 'ar' ? 'عرض التتبع' : 'View Tracking'}
            </Button>
          )
        }
      ] : [
        { key: 'id', label: 'ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'roleDetails.name', label: 'Role' },
        { key: 'directBranch.name', label: 'Branch' },
        { key: 'status', label: 'Status' },
      ]}
    />
  );
}
