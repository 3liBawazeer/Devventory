'use client';

import React, { useState } from 'react';
import { Loader2, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        setError(json.error || 'تعذر تسجيل الدخول');
        return;
      }
      window.location.assign('/');
    } catch {
      setError('تعذر الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full bg-background text-foreground flex items-center justify-center p-4"
    >
      <Card className="w-full max-w-md border-border bg-card shadow-xl">
        <CardHeader className="text-center space-y-3 pb-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-900/90 border border-border p-2.5 flex items-center justify-center">
            <img
              src="/devventory-logo-outline.png"
              alt="Devventory"
              className="h-full w-full object-contain"
            />
          </div>
          <div dir="ltr" className="brand-wordmark font-bold text-xl text-foreground">
            Dev<span>ventory</span>
          </div>
          <CardTitle className="text-base font-bold">تسجيل الدخول إلى مساحة العمل</CardTitle>
          <p className="text-xs text-muted-foreground">
            أدخل بيانات الحساب للوصول إلى مشاريعك وتطبيقاتك وملاحظاتك
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="h-3.5 w-3.5 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@masharee3y.local"
                  className="pr-9 text-left"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">كلمة المرور</label>
              <div className="relative">
                <Lock className="h-3.5 w-3.5 text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="password"
                  required
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-9 text-left"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2 text-xs text-destructive font-medium">
                {error}
              </div>
            )}

            <Button type="submit" disabled={loading} className="w-full h-10 font-semibold gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              دخول
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
