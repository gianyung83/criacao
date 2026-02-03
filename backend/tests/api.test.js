const request = require('supertest');
const { describe, it, beforeAll, expect } = require('vitest');
const bcrypt = require('bcryptjs');
const prisma = require('../src/prisma');
const app = require('../src/app');

const tenantId = 'test-tenant';

beforeAll(async () => {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.pipelineStage.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenantSettings.deleteMany();
  await prisma.tenant.deleteMany();

  await prisma.tenant.create({
    data: { id: tenantId, companyName: 'Tenant Test', isMaster: false }
  });
  await prisma.tenantSettings.create({
    data: { tenantId, companyName: 'Tenant Test' }
  });
  const passwordHash = await bcrypt.hash('123456', 10);
  await prisma.user.create({
    data: { tenantId, name: 'Admin', email: 'admin@test.com', passwordHash, role: 'ADMIN' }
  });
});

describe('Health and tenant header', () => {
  it('returns health', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
  });

  it('requires tenant header for ping', async () => {
    const response = await request(app).get('/api/tenant/ping');
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('TENANT_HEADER_REQUIRED');
  });
});

describe('Auth and leads', () => {
  it('logs in and creates lead', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .set('x-tenant-id', tenantId)
      .send({ email: 'admin@test.com', password: '123456' });

    expect(login.status).toBe(200);
    const token = login.body.data.token;

    const lead = await request(app)
      .post('/api/leads')
      .set('x-tenant-id', tenantId)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Lead 1' });

    expect(lead.status).toBe(200);
    const list = await request(app)
      .get('/api/leads')
      .set('x-tenant-id', tenantId)
      .set('Authorization', `Bearer ${token}`);

    expect(list.status).toBe(200);
    expect(list.body.data.length).toBeGreaterThan(0);
  });
});

describe('Group endpoints', () => {
  it('requires master headers', async () => {
    const response = await request(app)
      .post('/api/group/tenants')
      .set('x-tenant-id', tenantId);

    expect(response.status).toBe(401);
  });
});
