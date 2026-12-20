import { redirect } from 'next/navigation';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { changeRequests, projects } from '@/db/schema';
import { getSessionUser } from '@/lib/auth';
import { WorkspaceShell } from '@/components/workspace-shell';

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/');
  }

  const userProjects = await db
    .select({
      id: projects.id,
      name: projects.name,
      status: projects.status,
    })
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.updatedAt));

  const projectIds = userProjects.map((p) => p.id);
  const pendingCounts = new Map<string, number>();

  if (projectIds.length > 0) {
    const pendingRows = await db
      .select({ projectId: changeRequests.projectId })
      .from(changeRequests)
      .where(
        and(
          inArray(changeRequests.projectId, projectIds),
          eq(changeRequests.status, 'pending_approval')
        )
      );
    for (const row of pendingRows) {
      pendingCounts.set(
        row.projectId,
        (pendingCounts.get(row.projectId) ?? 0) + 1
      );
    }
  }

  const initialProjects = userProjects.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    counts: { pendingApproval: pendingCounts.get(p.id) ?? 0 },
  }));

  return (
    <WorkspaceShell user={user} initialProjects={initialProjects}>
      {children}
    </WorkspaceShell>
  );
}
