import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { eq } from 'drizzle-orm';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  attachments,
  auditLogs,
  changeRequests,
  projects,
  scopeItems,
  users,
} from './schema';

const DEMO_EMAIL = 'demo@scopelock.dev';
const shouldReset = process.argv.includes('--reset');

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function seed() {
  const { db } = await import('./index');
  console.log('Seeding ScopeLock demo workspace...');

  let [demoUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);

  if (!demoUser) {
    const passwordHash = await bcrypt.hash(
      crypto.randomBytes(24).toString('hex'),
      10
    );
    [demoUser] = await db
      .insert(users)
      .values({
        email: DEMO_EMAIL,
        passwordHash,
        name: 'Alex Rivera',
        businessName: 'Northstar Studio',
      })
      .returning();
    console.log('Created demo user:', demoUser.email);
  } else {
    console.log('Demo user already exists:', demoUser.email);
  }

  const existingProjects = await db
    .select()
    .from(projects)
    .where(eq(projects.userId, demoUser.id));

  if (existingProjects.length > 0 && !shouldReset) {
    console.log(
      `Demo workspace already has ${existingProjects.length} project(s). Pass --reset to re-seed.`
    );
    return;
  }

  if (existingProjects.length > 0 && shouldReset) {
    await db.delete(projects).where(eq(projects.userId, demoUser.id));
    console.log('Cleared existing demo projects (--reset).');
  }

  // --- Project 1: Acme Checkout Redesign ---
  const [p1] = await db
    .insert(projects)
    .values({
      userId: demoUser.id,
      name: 'Acme Checkout Redesign',
      clientName: 'Acme Retail Co.',
      clientEmail: 'ops@acmeretail.example',
      currency: 'USD',
      originalBudgetCents: 850000, // $8,500
      hourlyRateCents: 12500, // $125/hr
      status: 'active',
    })
    .returning();

  await db.insert(scopeItems).values([
    {
      projectId: p1.id,
      title: 'Mobile-first cart drawer & promo code field',
      description: 'Responsive drawer with real-time subtotal calculation.',
      isCompleted: true,
      sortOrder: 0,
    },
    {
      projectId: p1.id,
      title: 'Card payment form & address validation',
      description: 'Single-page checkout flow with inline error states.',
      isCompleted: true,
      sortOrder: 1,
    },
    {
      projectId: p1.id,
      title: 'Order confirmation page & receipt view',
      description: 'Summary breakdown and downloadable receipt layout.',
      isCompleted: false,
      sortOrder: 2,
    },
    {
      projectId: p1.id,
      title: 'Analytics funnel event instrumentation',
      description: 'Track checkout_started, payment_submitted, order_completed.',
      isCompleted: false,
      sortOrder: 3,
    },
  ]);

  const [cr1a, cr1b, cr1c, cr1d] = await db
    .insert(changeRequests)
    .values([
      {
        projectId: p1.id,
        title: 'Add Apple Pay & Google Pay express buttons',
        description:
          'Requested in Slack on Tuesday after design handoff. Requires merchant domain verification and wallet session API wiring outside the agreed card-only form.',
        classification: 'out_of_scope',
        estimatedHours: '8.00',
        extraCostCents: 100000, // $1,000
        status: 'approved',
        approvalToken: 'demo-acme-apple-pay-' + crypto.randomBytes(12).toString('hex'),
        tokenExpiresAt: daysFromNow(7),
        clientDecisionNote: 'Approved — please ship before the Friday promo launch.',
        decidedAt: daysAgo(2),
      },
      {
        projectId: p1.id,
        title: 'Multi-currency display switcher (USD / EUR / GBP)',
        description:
          'Client asked to show converted prices in cart and checkout using live FX rates. Original SOW specified USD-only checkout.',
        classification: 'out_of_scope',
        estimatedHours: '12.00',
        extraCostCents: 150000, // $1,500
        status: 'pending_approval',
        approvalToken: 'demo-acme-multicurrency-' + crypto.randomBytes(12).toString('hex'),
        tokenExpiresAt: daysFromNow(14),
      },
      {
        projectId: p1.id,
        title: 'Gift message & custom packaging note',
        description:
          'Optional gift message textarea on checkout plus printing note on warehouse packing slips.',
        classification: 'out_of_scope',
        estimatedHours: '5.00',
        extraCostCents: 62500, // $625
        status: 'deferred',
        approvalToken: 'demo-acme-gift-' + crypto.randomBytes(12).toString('hex'),
        tokenExpiresAt: daysFromNow(10),
        clientDecisionNote: 'Good idea, let us defer this to Phase 2 after launch.',
        decidedAt: daysAgo(4),
      },
      {
        projectId: p1.id,
        title: 'Update promo error copy for expired codes',
        description:
          'Clarified wording when an expired discount code is entered inside the cart drawer.',
        classification: 'in_scope',
        estimatedHours: '1.00',
        extraCostCents: 0,
        status: 'approved',
      },
    ])
    .returning();

  await db.insert(auditLogs).values([
    {
      changeRequestId: cr1a.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Logged as Out of Scope (8.00h).',
      createdAt: daysAgo(5),
    },
    {
      changeRequestId: cr1a.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'sent_for_approval',
      note: 'Generated client approval link.',
      createdAt: daysAgo(4),
    },
    {
      changeRequestId: cr1a.id,
      actorType: 'client',
      actorName: 'Maya Chen',
      action: 'approved',
      note: 'Approved — please ship before the Friday promo launch.',
      createdAt: daysAgo(2),
    },
    {
      changeRequestId: cr1b.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Logged as Out of Scope (12.00h).',
      createdAt: daysAgo(1),
    },
    {
      changeRequestId: cr1b.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'sent_for_approval',
      note: 'Generated client approval link.',
      createdAt: daysAgo(1),
    },
    {
      changeRequestId: cr1c.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Logged as Out of Scope (5.00h).',
      createdAt: daysAgo(6),
    },
    {
      changeRequestId: cr1c.id,
      actorType: 'client',
      actorName: 'Maya Chen',
      action: 'deferred',
      note: 'Good idea, let us defer this to Phase 2 after launch.',
      createdAt: daysAgo(4),
    },
    {
      changeRequestId: cr1d.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Minor copy tweak covered under original scope.',
      createdAt: daysAgo(3),
    },
  ]);

  await db.insert(attachments).values([
    {
      changeRequestId: cr1a.id,
      storageKey: `projects/${p1.id}/sample-slack-thread-apple-pay.png`,
      fileName: 'slack-apple-pay-request.png',
      mimeType: 'image/png',
      sizeBytes: 184320,
    },
    {
      changeRequestId: cr1b.id,
      storageKey: `projects/${p1.id}/sample-email-multicurrency.pdf`,
      fileName: 'client-fx-requirements.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 245760,
    },
  ]);

  // --- Project 2: Luminary SaaS Analytics Portal ---
  const [p2] = await db
    .insert(projects)
    .values({
      userId: demoUser.id,
      name: 'Luminary SaaS Analytics Portal',
      clientName: 'Luminary Labs',
      clientEmail: 'product@luminary.example',
      currency: 'USD',
      originalBudgetCents: 1200000, // $12,000
      hourlyRateCents: 14000, // $140/hr
      status: 'active',
    })
    .returning();

  await db.insert(scopeItems).values([
    {
      projectId: p2.id,
      title: 'Role-scoped KPI overview dashboard',
      isCompleted: true,
      sortOrder: 0,
    },
    {
      projectId: p2.id,
      title: 'Date range filtering & saved presets',
      isCompleted: true,
      sortOrder: 1,
    },
    {
      projectId: p2.id,
      title: 'Scheduled CSV email export endpoint',
      isCompleted: false,
      sortOrder: 2,
    },
  ]);

  const [cr2a, cr2b] = await db
    .insert(changeRequests)
    .values([
      {
        projectId: p2.id,
        title: 'Custom Slack alert webhooks for churn spikes',
        description:
          'Added outbound webhook dispatcher with retry logic when daily churn exceeds configurable threshold.',
        classification: 'out_of_scope',
        estimatedHours: '10.00',
        extraCostCents: 140000, // $1,400
        status: 'approved',
        clientDecisionNote: 'Greenlit by engineering lead.',
        decidedAt: daysAgo(6),
      },
      {
        projectId: p2.id,
        title: 'White-label PDF branding for enterprise clients',
        description:
          'Allow enterprise tenants to upload custom logos and footer disclaimers on exported reports.',
        classification: 'out_of_scope',
        estimatedHours: '6.50',
        extraCostCents: 91000, // $910
        status: 'draft',
      },
    ])
    .returning();

  await db.insert(auditLogs).values([
    {
      changeRequestId: cr2a.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Logged as Out of Scope (10.00h).',
      createdAt: daysAgo(9),
    },
    {
      changeRequestId: cr2a.id,
      actorType: 'client',
      actorName: 'Daniel Brooks',
      action: 'approved',
      note: 'Greenlit by engineering lead.',
      createdAt: daysAgo(6),
    },
    {
      changeRequestId: cr2b.id,
      actorType: 'freelancer',
      actorName: demoUser.name,
      action: 'created',
      note: 'Draft estimate awaiting scoping call.',
      createdAt: daysAgo(1),
    },
  ]);

  await db.insert(attachments).values([
    {
      changeRequestId: cr2a.id,
      storageKey: `projects/${p2.id}/sample-webhook-diagram.png`,
      fileName: 'churn-alert-flow-mock.png',
      mimeType: 'image/png',
      sizeBytes: 312400,
    },
  ]);

  // --- Project 3: Harbor Logistics Dispatch API ---
  const [p3] = await db
    .insert(projects)
    .values({
      userId: demoUser.id,
      name: 'Harbor Logistics Dispatch API',
      clientName: 'Harbor Freight Tech',
      clientEmail: 'eng@harborfreight.example',
      currency: 'USD',
      originalBudgetCents: 600000, // $6,000
      hourlyRateCents: 12000, // $120/hr
      status: 'completed',
    })
    .returning();

  await db.insert(scopeItems).values([
    {
      projectId: p3.id,
      title: 'REST endpoints for shipment status updates',
      isCompleted: true,
      sortOrder: 0,
    },
    {
      projectId: p3.id,
      title: 'Idempotent webhook receiver for carrier events',
      isCompleted: true,
      sortOrder: 1,
    },
    {
      projectId: p3.id,
      title: 'OpenAPI 3.1 spec & integration test suite',
      isCompleted: true,
      sortOrder: 2,
    },
  ]);

  const [cr3a, cr3b] = await db
    .insert(changeRequests)
    .values([
      {
        projectId: p3.id,
        title: 'Add batch CSV manifest import endpoint',
        description:
          'Bulk upload endpoint parsing up to 5,000 rows per dispatch batch with row-level error reports.',
        classification: 'out_of_scope',
        estimatedHours: '7.00',
        extraCostCents: 84000, // $840
        status: 'approved',
        clientDecisionNote: 'Approved for v1 release.',
        decidedAt: daysAgo(15),
      },
      {
        projectId: p3.id,
        title: 'Real-time SMS alerts via Twilio',
        description: 'Send carrier arrival SMS notifications directly from the API.',
        classification: 'out_of_scope',
        estimatedHours: '9.00',
        extraCostCents: 108000, // $1,080
        status: 'rejected',
        clientDecisionNote: 'Handled by our existing ops tool — skip.',
        decidedAt: daysAgo(18),
      },
    ])
    .returning();

  await db.insert(auditLogs).values([
    {
      changeRequestId: cr3a.id,
      actorType: 'client',
      actorName: 'Priya Patel',
      action: 'approved',
      note: 'Approved for v1 release.',
      createdAt: daysAgo(15),
    },
    {
      changeRequestId: cr3b.id,
      actorType: 'client',
      actorName: 'Priya Patel',
      action: 'rejected',
      note: 'Handled by our existing ops tool — skip.',
      createdAt: daysAgo(18),
    },
  ]);

  console.log('Seeded 3 demo projects, 10 scope items, 8 change requests, and 3 sample attachments!');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
