import { PublicApprovalClient } from '@/components/public-approval-client';

export default async function PublicApprovalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <PublicApprovalClient token={token} />;
}
