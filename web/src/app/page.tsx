import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/server/auth/server-session';
import { AppWorkspace } from '@/components/AppWorkspace';

async function AuthenticatedApp() {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/login');
  }
  return <AppWorkspace userEmail={session.email} userName={session.name} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="h-screen w-screen bg-background text-muted-foreground flex flex-col items-center justify-center gap-3 text-xs"
        >
          <img src="/devventory-logo-outline.png" alt="Devventory" className="w-16 h-16 object-contain opacity-80" />
          <span>جارٍ تجهيز مساحة العمل...</span>
        </div>
      }
    >
      <AuthenticatedApp />
    </Suspense>
  );
}
