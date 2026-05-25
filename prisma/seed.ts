import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const TASK_TITLES = [
  "Migrate auth service to OAuth2.1",
  "Implement WebSocket connection pooling",
  "Optimize PostgreSQL query planner",
  "Refactor middleware chain architecture",
  "Build real-time notification pipeline",
  "Design rate-limiter token bucket",
  "Set up Prometheus metrics exporter",
  "Create Grafana dashboard templates",
  "Implement circuit breaker pattern",
  "Add distributed tracing with OpenTelemetry",
  "Containerize legacy monolith services",
  "Write E2E test suite for checkout flow",
  "Configure CDN edge caching rules",
  "Audit IAM policies and rotate keys",
  "Build CSV bulk-import pipeline",
  "Implement SSR hydration strategy",
  "Design event-driven saga orchestrator",
  "Patch CVE-2025-31498 in dependencies",
  "Implement cursor-based pagination API",
  "Build admin audit trail viewer",
  "Create service mesh sidecar config",
  "Optimize Docker image layer caching",
  "Implement CQRS read model projections",
  "Design blue-green deployment pipeline",
  "Build feature flag management UI",
  "Implement idempotency key middleware",
  "Create database migration rollback plan",
  "Set up log aggregation with Loki",
  "Build health check aggregation proxy",
  "Implement graceful shutdown handlers",
  "Design tenant isolation strategy",
  "Create API versioning middleware",
  "Build background job retry scheduler",
  "Implement request deduplication layer",
  "Create synthetic monitoring probes",
  "Build canary release traffic splitter",
  "Implement data masking for PII fields",
  "Design connection pool auto-scaler",
  "Create incident runbook templates",
  "Build deployment approval workflow",
  "Implement stale cache invalidation",
  "Design multi-region failover strategy",
  "Create load test scenario scripts",
  "Build API contract testing harness",
  "Implement webhook retry with backoff",
  "Design event replay mechanism",
  "Create SLO burn-rate alerting rules",
  "Build config hot-reload mechanism",
  "Implement request prioritization queue",
  "Design zero-downtime schema migration",
  "Create chaos engineering experiments",
  "Build observability correlation IDs",
  "Implement batch processing pipeline",
  "Design API gateway routing rules",
  "Create service dependency graph",
  "Build automated rollback triggers",
  "Implement request coalescing layer",
  "Design data retention policies",
  "Create performance regression detector",
  "Build secret rotation automation",
];

const AUDIT_ACTIONS = ["CREATE", "UPDATE", "STATUS_CHANGE", "DELETE"];
const AUDIT_ENTITIES = [
  "Task: Migrate auth service to OAuth2.1",
  "Task: Implement WebSocket connection pooling",
  "Project: Core Infrastructure",
  "Project: API Gateway v2",
  "Task: Optimize PostgreSQL query planner",
  "Task: Refactor middleware chain architecture",
  "Task: Build real-time notification pipeline",
  "Project: Frontend Sprint Q3",
  "Task: Design rate-limiter token bucket",
  "Task: Set up Prometheus metrics exporter",
  "User: member3@taskforge.dev (role changed)",
  "Task: Implement circuit breaker pattern",
  "Project: Legacy Patching",
  "Task: Add distributed tracing",
  "Task: Containerize legacy monolith services",
];

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const adminPassword = await bcrypt.hash("admin123", 12);
  const memberPassword = await bcrypt.hash("member123", 12);

  const admins = [];
  const adminData = [
    { email: "admin1@taskmanager.com", name: "Admin One" },
    { email: "admin2@taskforge.dev", name: "Admin Two" },
  ];
  for (const a of adminData) {
    const user = await prisma.user.create({
      data: { email: a.email, password: adminPassword, name: a.name, role: "ADMIN" },
    });
    admins.push(user);
  }

  const members = [];
  for (let i = 1; i <= 13; i++) {
    const user = await prisma.user.create({
      data: { email: `member${i}@taskforge.dev`, password: memberPassword, name: `Member ${i}`, role: "MEMBER" },
    });
    members.push(user);
  }

  const allUsers = [...admins, ...members];

  const projectData = [
    { name: "Core Infra", description: "Platform reliability, observability, and scaling initiatives." },
    { name: "API Gateway", description: "Next-gen API gateway with rate limiting and request routing." },
    { name: "Legacy Patching", description: "Security patches and dependency upgrades for legacy services." },
    { name: "Frontend Sprint", description: "Q3 feature sprint for dashboard, onboarding, and analytics UI." },
    { name: "DevOps Pipeline", description: "CI/CD automation, container orchestration, and deployment tooling." },
    { name: "Data Platform", description: "ETL pipelines, data lake ingestion, and analytics infrastructure." },
    { name: "Security Hardening", description: "IAM audit, secret rotation, PII masking, and compliance." },
    { name: "Mobile SDK", description: "Cross-platform SDK for iOS and Android client integrations." },
  ];

  const projects = [];
  for (const p of projectData) {
    const project = await prisma.project.create({
      data: { name: p.name, description: p.description, ownerId: randomElement(admins).id },
    });
    projects.push(project);
  }

  const statuses = ["TODO", "IN_PROGRESS", "DONE"] as const;
  const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

  const taskRecords = [];

  for (let i = 0; i < 10; i++) {
    taskRecords.push({
      title: TASK_TITLES[i],
      description: `Critical work item requiring immediate attention and cross-team coordination.`,
      status: randomElement(["TODO", "IN_PROGRESS"] as const),
      priority: randomElement(["HIGH", "URGENT"] as const),
      dueDate: daysAgo(Math.floor(Math.random() * 5) + 3),
      assignedTo: randomElement(allUsers).id,
      projectId: randomElement(projects).id,
    });
  }

  const numRemaining = 50; 
  for (let i = 10; i < 10 + numRemaining; i++) {
    const roll = Math.random();
    let status: (typeof statuses)[number];
    if (roll < 0.2) status = "TODO";
    else if (roll < 0.6) status = "IN_PROGRESS";
    else status = "DONE";

    const priority = randomElement([...priorities]);

    let dueDate: Date | null = null;
    if (Math.random() > 0.15) {
      if (status === "DONE") {
        dueDate = daysAgo(Math.floor(Math.random() * 14) + 1);
      } else {
        dueDate = daysFromNow(Math.floor(Math.random() * 30) + 1);
      }
    }

    taskRecords.push({
      title: TASK_TITLES[i % TASK_TITLES.length],
      description: `Scheduled work item for the current sprint cycle. Requires implementation and review.`,
      status,
      priority,
      dueDate,
      assignedTo: randomElement(allUsers).id,
      projectId: randomElement(projects).id,
    });
  }

  await prisma.task.createMany({ data: taskRecords });

  const auditRecords = [];
  for (let i = 0; i < 30; i++) {
    auditRecords.push({
      action: randomElement(AUDIT_ACTIONS),
      entity: randomElement(AUDIT_ENTITIES),
      userId: randomElement(allUsers).id,
      createdAt: daysAgo(Math.floor(Math.random() * 7)),
    });
  }
  await prisma.auditLog.createMany({ data: auditRecords });

  console.log("=== SEED COMPLETE ===");
  console.log(`Users:     ${allUsers.length} (${admins.length} admins, ${members.length} members)`);
  console.log(`Projects:  ${projects.length}`);
  console.log(`Tasks:     ${taskRecords.length}`);
  console.log(`AuditLogs: ${auditRecords.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
