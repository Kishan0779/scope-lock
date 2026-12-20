import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { ProjectDetailClient } from '@/components/project-detail-client';

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  const { id } = await params;

  return <ProjectDetailClient projectId={id} isDemo={user.isDemo} />;
}
