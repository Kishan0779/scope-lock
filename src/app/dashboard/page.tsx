import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { AppHeader } from '@/components/app-header';
import { DashboardClient } from '@/components/dashboard-client';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcfb]">
      <AppHeader user={user} />
      <DashboardClient userName={user.name} />
    </div>
  );
}
