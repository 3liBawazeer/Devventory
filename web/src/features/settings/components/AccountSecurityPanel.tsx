'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, KeyRound, Loader2, Shield, User as UserIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export const AccountSecurityPanel: React.FC = () => {
  const { isRTL } = useLanguage();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadingUser, setLoadingUser] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((json) => {
        if (json?.success && json.data) {
          setName(json.data.name || '');
          setEmail(json.data.email || '');
        }
      })
      .catch(() => {})
      .finally(() => setLoadingUser(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (newPassword && newPassword !== confirmPassword) {
      setError(
        isRTL
          ? 'كلمة المرور الجديدة وتأكيدها غير متطابقين'
          : 'New password and confirmation do not match'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: string };
      if (!res.ok || !json.success) {
        setError(json.error || (isRTL ? 'تعذر حفظ التعديلات' : 'Failed to save changes'));
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMsg(
        isRTL
          ? 'تم تحديث بيانات الحساب وكلمة المرور بنجاح'
          : 'Account details and password updated successfully'
      );
      router.refresh();
    } catch {
      setError(isRTL ? 'تعذر الاتصال بالخادم' : 'Network error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3 border-b border-border/50">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm">
                {isRTL ? 'الحساب وكلمة المرور' : 'Account & Password'}
              </CardTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {isRTL
                  ? 'تحديث بيانات الحساب أو تغيير كلمة مرور تسجيل الدخول'
                  : 'Update your account details or change your login password'}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6">
          {loadingUser ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{isRTL ? 'جاري تحميل بيانات الحساب...' : 'Loading account details...'}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 max-w-lg">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{isRTL ? 'الاسم' : 'Name'}</span>
                  </label>
                  <Input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {isRTL ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <Input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="text-left font-mono text-xs"
                  />
                </div>
              </div>

              <div className="border-t border-border/60 pt-4 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  <span>{isRTL ? 'تغيير كلمة المرور' : 'Change Password'}</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    {isRTL ? 'كلمة المرور الحالية *' : 'Current Password *'}
                  </label>
                  <Input
                    type="password"
                    required
                    dir="ltr"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="text-left"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      {isRTL ? 'كلمة المرور الجديدة' : 'New Password'}
                    </label>
                    <Input
                      type="password"
                      dir="ltr"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isRTL ? '6 أحرف على الأقل' : 'At least 6 chars'}
                      className="text-left"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-foreground">
                      {isRTL ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                    </label>
                    <Input
                      type="password"
                      dir="ltr"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="text-left"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2 text-xs text-destructive font-medium">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-500 font-medium flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isRTL ? 'حفظ التغييرات' : 'Save Changes'}</span>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
