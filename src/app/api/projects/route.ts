import { NextResponse } from 'next/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { changeRequests, projects, scopeItems } from '@/db/schema';
import {
  badRequest,
  formatZodError,
  parseJsonBody,
  serverError,
  unauthorized,
} from '@/lib/api';
import { getSessionUser } from '@/lib/auth';
import { computeProjectBudgetRollup } from '@/lib/money';
import { createProjectSchema } from '@/lib/validations';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const userProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, user.id))
      .orderBy(desc(projects.updatedAt));

    if (userProjects.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    const projectIds = userProjects.map((p) => p.id);

    const [allChangeRequests, allScopeItems] = await Promise.all([
      db
        .select()
        .from(changeRequests)
        .where(inArray(changeRequests.projectId, projectIds)),
      db
        .select({
          id: scopeItems.id,
          projectId: scopeItems.projectId,
          isCompleted: scopeItems.isCompleted,
        })
        .from(scopeItems)
        .where(inArray(scopeItems.projectId, projectIds)),
    ]);

    const enriched = userProjects.map((project) => {
      const projectCrs = allChangeRequests.filter(
        (cr) => cr.projectId === project.id
      );
      const projectScopes = allScopeItems.filter(
        (si) => si.projectId === project.id
      );
      const budget = computeProjectBudgetRollup(
        project.originalBudgetCents,
        projectCrs
      );
      return {
        ...project,
        budget,
        counts: {
          scopeItemsTotal: projectScopes.length,
          scopeItemsCompleted: projectScopes.filter((s) => s.isCompleted).length,
          changeRequestsTotal: projectCrs.length,
          pendingApproval: projectCrs.filter(
            (cr) => cr.status === 'pending_approval'
          ).length,
        },
      };
    });

    return NextResponse.json({ projects: enriched });
  } catch (err) {
    return serverError(err, 'Failed to fetch projects');
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();

    const body = await parseJsonBody(request);
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest('Invalid project data', formatZodError(parsed.error));
    }

    const [created] = await db
      .insert(projects)
      .values({
        userId: user.id,
        name: parsed.data.name,
        clientName: parsed.data.clientName,
        clientEmail: parsed.data.clientEmail || null,
        currency: parsed.data.currency,
        originalBudgetCents: parsed.data.originalBudgetCents,
        hourlyRateCents: parsed.data.hourlyRateCents,
      })
      .returning();

    return NextResponse.json(
      {
        project: {
          ...created,
          budget: computeProjectBudgetRollup(created.originalBudgetCents, []),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return serverError(err, 'Failed to create project');
  }
}
