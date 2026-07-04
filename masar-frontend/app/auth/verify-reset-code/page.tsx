'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function VerifyResetCodePage() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  return (
    <div className="mx-auto max-w-md space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900">Verify Reset Code</h1>
      <form
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setError('');
          setMessage('');
          try {
            await authApi.verifyResetCode(code);
            setMessage('Code verified. Continue to reset password.');
          } catch (err: any) {
            setError(err.message || 'Verification failed');
          }
        }}
      >
        <div>
          <Label className="mb-1 block text-slate-700">Reset code</Label>
          <Input value={code} onChange={(event) => setCode(event.target.value)} />
        </div>
        {message && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        <Button>Verify</Button>
      </form>
      <Link href="/auth/reset-password" className="text-sm text-slate-700 underline">Reset password</Link>
    </div>
  );
}
