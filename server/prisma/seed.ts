import 'dotenv/config';
import { CaseStage, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_USERS: Array<{ email: string; password: string; role: Role; fullName: string }> = [
  { email: 'customer@glimmora.ai',   password: 'Customer@123',   role: Role.customer,    fullName: 'Demo Customer' },
  { email: 'agent@glimmora.ai',      password: 'Agent@123',      role: Role.agent,       fullName: 'Demo Agent' },
  { email: 'ops@glimmora.ai',        password: 'Ops@123',        role: Role.ops,         fullName: 'Demo Ops' },
  { email: 'medical@glimmora.ai',    password: 'Medical@123',    role: Role.medical,     fullName: 'Demo Medical' },
  { email: 'underwriter@glimmora.ai',password: 'Underwriter@123',role: Role.underwriter, fullName: 'Demo Underwriter' },
  { email: 'manager@glimmora.ai',    password: 'Manager@123',    role: Role.manager,     fullName: 'Demo Manager' },
  { email: 'admin@glimmora.ai',      password: 'Admin@123',      role: Role.admin,       fullName: 'Demo Admin' },
  { email: 'regulator@glimmora.ai',  password: 'Regulator@123',  role: Role.regulator,   fullName: 'Demo Regulator' },
];

const PLANS = [
  {
    slug: 'term-life-pro', name: 'Term Life Pro', category: 'Life' as const,
    cover: '₹1,00,00,000', premium: '₹12,000/yr',
    monthlyPremium: 1000, quarterlyPremium: 3000, yearlyPremium: 12000,
    description: 'High-cover pure term plan for working professionals.',
    tagline: 'Secure your family\'s future',
    features: ['1 Cr cover', '₹12K/yr premium', 'No medicals up to age 35'],
    targetUsers: 'Salaried 25-50', minAge: 18, maxAge: 65, popular: true,
  },
  {
    slug: 'health-shield-plus', name: 'Health Shield Plus', category: 'Health' as const,
    cover: '₹25,00,000', premium: '₹18,500/yr',
    monthlyPremium: 1542, quarterlyPremium: 4625, yearlyPremium: 18500,
    description: 'Comprehensive family health cover with hospital network.',
    tagline: 'Cashless across 10,000+ hospitals',
    features: ['Family floater', 'Day-care covered', 'No co-pay'],
    targetUsers: 'Families', minAge: 1, maxAge: 70, popular: true,
  },
  {
    slug: 'critical-illness-shield', name: 'Critical Illness Shield', category: 'Critical_Illness' as const,
    cover: '₹50,00,000', premium: '₹9,800/yr',
    monthlyPremium: 817, quarterlyPremium: 2450, yearlyPremium: 9800,
    description: 'Lump-sum payout on diagnosis of 30+ critical illnesses.',
    tagline: 'Lump-sum on diagnosis',
    features: ['30+ illnesses covered', 'Lump-sum payout'],
    targetUsers: 'Adults 30-60', minAge: 18, maxAge: 65,
  },
];

// ---- Default RBAC matrix ----
const PERMISSIONS: Array<{ role: Role; resource: string; action: string; scope?: string }> = [
  // Customer
  { role: Role.customer, resource: 'application', action: 'create' },
  { role: Role.customer, resource: 'application', action: 'read', scope: 'own' },
  { role: Role.customer, resource: 'application', action: 'addDocuments', scope: 'own' },
  { role: Role.customer, resource: 'claim',       action: 'create', scope: 'own' },
  { role: Role.customer, resource: 'claim',       action: 'read', scope: 'own' },
  { role: Role.customer, resource: 'profile',     action: 'read', scope: 'own' },
  { role: Role.customer, resource: 'profile',     action: 'update', scope: 'own' },
  // Agent
  { role: Role.agent, resource: 'proposal', action: 'create' },
  { role: Role.agent, resource: 'proposal', action: 'read', scope: 'own' },
  { role: Role.agent, resource: 'application', action: 'read', scope: 'own' },
  // Ops
  { role: Role.ops, resource: 'application', action: 'read', scope: 'all' },
  { role: Role.ops, resource: 'application', action: 'advance' },
  { role: Role.ops, resource: 'application', action: 'requestDocument' },
  { role: Role.ops, resource: 'application', action: 'addNote' },
  { role: Role.ops, resource: 'application', action: 'assign' },
  // Medical
  { role: Role.medical, resource: 'application', action: 'read', scope: 'assigned' },
  { role: Role.medical, resource: 'application', action: 'advance' },
  { role: Role.medical, resource: 'application', action: 'requestDocument' },
  { role: Role.medical, resource: 'application', action: 'addNote' },
  // Underwriter
  { role: Role.underwriter, resource: 'application', action: 'read', scope: 'assigned' },
  { role: Role.underwriter, resource: 'application', action: 'decide' },
  { role: Role.underwriter, resource: 'application', action: 'advance' },
  { role: Role.underwriter, resource: 'application', action: 'requestDocument' },
  { role: Role.underwriter, resource: 'application', action: 'addNote' },
  // Manager
  { role: Role.manager, resource: 'application', action: 'read', scope: 'all' },
  { role: Role.manager, resource: 'application', action: 'decide' },
  { role: Role.manager, resource: 'application', action: 'advance' },
  { role: Role.manager, resource: 'application', action: 'override' },
  { role: Role.manager, resource: 'application', action: 'assign' },
  // Admin
  { role: Role.admin, resource: 'user',  action: 'create' },
  { role: Role.admin, resource: 'user',  action: 'read' },
  { role: Role.admin, resource: 'user',  action: 'update' },
  { role: Role.admin, resource: 'user',  action: 'delete' },
  { role: Role.admin, resource: 'plan',  action: 'create' },
  { role: Role.admin, resource: 'plan',  action: 'update' },
  { role: Role.admin, resource: 'plan',  action: 'delete' },
  { role: Role.admin, resource: 'audit', action: 'read' },
  // Regulator
  { role: Role.regulator, resource: 'application', action: 'read', scope: 'all' },
  { role: Role.regulator, resource: 'audit',       action: 'read' },
  { role: Role.regulator, resource: 'decision',    action: 'read' },
];

async function main() {
  console.log('Seeding users...');
  for (const u of DEMO_USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash: await bcrypt.hash(u.password, 10),
        fullName: u.fullName,
        role: u.role,
        emailVerified: true,
      },
    });
  }

  console.log('Seeding role permissions...');
  for (const p of PERMISSIONS) {
    await prisma.rolePermission.upsert({
      where: { role_resource_action: { role: p.role, resource: p.resource, action: p.action } },
      update: { scope: p.scope ?? null },
      create: { role: p.role, resource: p.resource, action: p.action, scope: p.scope ?? null },
    });
  }

  console.log('Seeding SLA targets...');
  const SLA_TARGETS: Array<{ stage: CaseStage; warnHours: number; breachHours: number }> = [
    { stage: 'submitted',       warnHours: 24, breachHours: 48 },
    { stage: 'ops_review',      warnHours: 12, breachHours: 24 },
    { stage: 'medical_pending', warnHours: 24, breachHours: 48 },
    { stage: 'medical_review',  warnHours: 24, breachHours: 72 },
    { stage: 'uw_review',       warnHours: 48, breachHours: 96 },
  ];
  for (const t of SLA_TARGETS) {
    await prisma.slaTarget.upsert({
      where: { stage: t.stage },
      update: { warnHours: t.warnHours, breachHours: t.breachHours },
      create: t,
    });
  }

  console.log('Seeding plans...');
  for (const p of PLANS) {
    await prisma.plan.upsert({
      where: { slug: p.slug },
      update: {},
      create: { ...p },
    });
  }

  console.log('Seeding sample applications...');
  const customer = await prisma.user.findUnique({ where: { email: 'customer@glimmora.ai' } });
  if (customer) {
    const samples = [
      {
        id: 'APP-MED01',
        customerId: customer.id,
        customerData: { name: 'Asha Nair',   age: 34, email: 'asha@x.com',   phone: '+91 90000 11111', occupation: 'SWE' },
        medicalData:  { height: '165 cm', weight: '62 kg', smoker: false, preExisting: 'Hypertension - controlled' },
        planSnapshot: { name: 'Term Life Pro', cover: '₹1,00,00,000', premium: '₹12,000/yr' },
        riskScore: 42, completeness: 80, status: 'Pending' as const, stage: 'medical_review' as const,
      },
      {
        id: 'APP-MED02',
        customerId: customer.id,
        customerData: { name: 'Rohit Mehra', age: 47, email: 'rohit@x.com',  phone: '+91 90000 22222', occupation: 'Consultant' },
        medicalData:  { height: '172 cm', weight: '85 kg', smoker: false, preExisting: 'COPD' },
        planSnapshot: { name: 'Health Shield Plus', cover: '₹25,00,000', premium: '₹18,500/yr' },
        riskScore: 68, completeness: 65, status: 'Pending' as const, stage: 'medical_review' as const,
      },
      {
        id: 'APP-MED03',
        customerId: customer.id,
        customerData: { name: 'Priya Sharma', age: 52, email: 'priya@x.com', phone: '+91 90000 33333', occupation: 'Teacher' },
        medicalData:  { height: '158 cm', weight: '78 kg', smoker: false, preExisting: 'Type 2 Diabetes' },
        planSnapshot: { name: 'Critical Illness Shield', cover: '₹50,00,000', premium: '₹9,800/yr' },
        riskScore: 71, completeness: 55, status: 'Need_Info' as const, stage: 'medical_pending' as const,
      },
    ];

    for (const s of samples) {
      await prisma.application.upsert({
        where: { id: s.id },
        update: {},
        create: {
          ...s,
          history: [{ at: Date.now(), text: 'Application submitted' }],
          stageHistory: { create: [{ stage: s.stage, byName: 'System', note: 'Seeded' }] },
        },
      });
    }
  }

  console.log('Seed complete.');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
