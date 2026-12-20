import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { WorkspaceShell } from '@/components/workspace-shell';
import { DashboardClient } from '@/components/dashboard-client';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  return (
    <WorkspaceShell user={user}>
      <DashboardClient userName={user.name} />
    </WorkspaceShell>
  );
}
