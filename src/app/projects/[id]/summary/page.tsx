import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { WorkspaceShell } from '@/components/workspace-shell';
import { BillingSummaryClient } from '@/components/billing-summary-client';

export default async function BillingSummaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  const { id } = await params;

  return (
    <WorkspaceShell user={user}>
      <BillingSummaryClient
        projectId={id}
        ownerName={user.name}
        ownerBusiness={user.businessName}
      />
    </WorkspaceShell>
  );
}
