'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="mx-auto max-w-md space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Forgot Password</h1>
        <p className="text-sm text-slate-600">Request a reset code by email or phone identifier.</p>
      </div>
      <form
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setError('');
          setMessage('');
          try {
            await authApi.forgotPassword(identifier);
            setMessage('If an account exists, a reset code was sent.');
          } catch (err: any) {
            setError(err.message || 'Request failed');
          }
        }}
      >
        <div>
          <Label className="mb-1 block text-slate-700">Email or phone</Label>
          <Input value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
        </div>
        {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <Button>Send reset code</Button>
      </form>
      <Link href="/auth/verify-reset-code" className="text-sm text-slate-700 underline">Verify code</Link>
    </div>
  );
}
