import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { AppHeader } from '@/components/app-header';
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

  return (
    <div className="min-h-screen flex flex-col bg-[#fafcfb]">
      <AppHeader user={user} />
      <ProjectDetailClient projectId={id} isDemo={user.isDemo} />
    </div>
  );
}
