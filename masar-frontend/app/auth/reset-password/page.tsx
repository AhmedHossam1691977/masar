'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ResetPasswordPage() {
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
      <form
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setError('');
          setMessage('');
          try {
            await authApi.resetPassword(code, newPassword, confirmPassword);
            setMessage('Password reset. You can log in now.');
          } catch (err: any) {
            setError(err.message || 'Reset failed');
          }
        }}
      >
        <div>
          <Label className="mb-1 block text-slate-700">Reset code</Label>
          <Input value={code} onChange={(event) => setCode(event.target.value)} />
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
        <Button>Reset password</Button>
      </form>
      <Link href="/login" className="text-sm text-slate-700 underline">Back to login</Link>
    </div>
  );
}
