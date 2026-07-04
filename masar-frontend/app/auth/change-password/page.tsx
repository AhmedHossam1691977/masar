'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi, apiClient } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  return (
    <div className="mx-auto max-w-md space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Change Password</h1>
        <p className="text-sm text-slate-600">
          Changing password invalidates all active sessions. You will be sent back to login.
        </p>
      </div>
      <form
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setError('');
          setMessage('');
          setIsSaving(true);
          try {
            await authApi.changePassword(currentPassword, newPassword, confirmPassword);
            apiClient.setToken(null);
            setMessage('Password changed. Please log in again.');
            setTimeout(() => router.push('/login'), 800);
          } catch (err: any) {
            setError(err.message || 'Password change failed');
          } finally {
            setIsSaving(false);
          }
        }}
      >
        <div>
          <Label className="mb-1 block text-slate-700">Current password</Label>
          <Input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        </div>
        <div>
          <Label className="mb-1 block text-slate-700">New password</Label>
          <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        </div>
        <div>
          <Label className="mb-1 block text-slate-700">Confirm password</Label>
          <Input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
        </div>
        {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <Button disabled={isSaving}>{isSaving ? 'Saving...' : 'Change password'}</Button>
      </form>
    </div>
  );
}
