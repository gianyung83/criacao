const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const config = require('./config');
const prisma = require('./prisma');
const tenantMiddleware = require('./middleware/tenant');
const { authMiddleware, requireRole } = require('./middleware/auth');
const masterOnly = require('./middleware/master');
const catalog = require('./integrations/catalog');
const { encryptJson, decryptJson, maskSecrets } = require('./utils/crypto');
const whatsappManager = require('./whatsapp/manager');

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use(tenantMiddleware);

app.get('/api/health', (req, res) => {
  return res.json({ ok: true });
});

app.get('/api/tenant/ping', (req, res) => {
  return res.json({ ok: true, tenantId: req.tenant.id });
});

app.post('/api/auth/register', async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(6)
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }

  const { name, email, password } = parsed.data;
  const existing = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId: req.tenant.id, email } }
  });
  if (existing) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: 'EMAIL_ALREADY_USED' });
  }

  const userCount = await prisma.user.count({ where: { tenantId: req.tenant.id } });
  const role = userCount === 0 ? 'ADMIN' : 'OPERATOR';
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { tenantId: req.tenant.id, name, email, passwordHash, role }
  });

  return res.json({ ok: true, data: { id: user.id, email: user.email, role: user.role, tenantId: user.tenantId } });
});

app.post('/api/auth/login', async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({
    where: { tenantId_email: { tenantId: req.tenant.id, email } }
  });
  if (!user) {
    return res.status(401).json({ ok: false, error: 'UNAUTHORIZED' });
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ ok: false, error: 'UNAUTHORIZED' });
  }
  const token = jwt.sign({ userId: user.id, tenantId: user.tenantId }, config.jwtSecret, { expiresIn: '8h' });
  return res.json({ ok: true, data: { token, user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenantId } } });
});

app.post('/api/leads', authMiddleware, async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    source: z.string().optional(),
    status: z.string().optional(),
    notes: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenant.id } });
  const lead = await prisma.lead.create({
    data: {
      tenantId: req.tenant.id,
      name: data.name,
      phone: data.phone,
      email: data.email,
      source: data.source,
      status: data.status || settings?.defaultLeadStatus || 'Novo',
      notes: data.notes
    }
  });
  return res.json({ ok: true, data: lead });
});

app.get('/api/leads', authMiddleware, async (req, res) => {
  const take = Number(req.query.take || 50);
  const skip = Number(req.query.skip || 0);
  const leads = await prisma.lead.findMany({
    where: { tenantId: req.tenant.id },
    orderBy: { createdAt: 'desc' },
    take,
    skip
  });
  return res.json({ ok: true, data: leads });
});

app.get('/api/leads/:id', authMiddleware, async (req, res) => {
  const lead = await prisma.lead.findFirst({ where: { id: req.params.id, tenantId: req.tenant.id } });
  if (!lead) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  return res.json({ ok: true, data: lead });
});

app.patch('/api/leads/:id', authMiddleware, async (req, res) => {
  const schema = z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    source: z.string().optional(),
    status: z.string().optional(),
    notes: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const lead = await prisma.lead.update({
    where: { id: req.params.id },
    data: parsed.data
  }).catch(() => null);
  if (!lead || lead.tenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  return res.json({ ok: true, data: lead });
});

app.get('/api/pipeline', authMiddleware, async (req, res) => {
  const stages = await prisma.pipelineStage.findMany({
    where: { tenantId: req.tenant.id },
    orderBy: { order: 'asc' }
  });
  return res.json({ ok: true, data: stages });
});

app.put('/api/pipeline', authMiddleware, requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  const schema = z.object({ stages: z.array(z.string().min(1)) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  await prisma.pipelineStage.deleteMany({ where: { tenantId: req.tenant.id } });
  const creations = parsed.data.stages.map((name, index) => ({
    tenantId: req.tenant.id,
    name,
    order: index
  }));
  await prisma.pipelineStage.createMany({ data: creations });
  const stages = await prisma.pipelineStage.findMany({ where: { tenantId: req.tenant.id }, orderBy: { order: 'asc' } });
  return res.json({ ok: true, data: stages });
});

app.get('/api/settings', authMiddleware, async (req, res) => {
  const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: req.tenant.id } });
  return res.json({ ok: true, data: settings });
});

app.put('/api/settings', authMiddleware, requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  const schema = z.object({
    companyName: z.string().min(1),
    companyLegalName: z.string().optional(),
    cnpj: z.string().optional(),
    timezone: z.string().optional(),
    language: z.string().optional(),
    currency: z.string().optional(),
    brandingPrimaryColor: z.string().optional(),
    logoUrl: z.string().optional(),
    defaultLeadStatus: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const settings = await prisma.tenantSettings.upsert({
    where: { tenantId: req.tenant.id },
    update: data,
    create: { tenantId: req.tenant.id, ...data }
  });
  return res.json({ ok: true, data: settings });
});

app.get('/api/users', authMiddleware, requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  const users = await prisma.user.findMany({ where: { tenantId: req.tenant.id } });
  return res.json({ ok: true, data: users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role })) });
});

app.post('/api/users', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR', 'VIEWER'])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const { name, email, password, role } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { tenantId: req.tenant.id, name, email, passwordHash, role }
  });
  return res.json({ ok: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.patch('/api/users/:id/role', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const schema = z.object({ role: z.enum(['ADMIN', 'MANAGER', 'OPERATOR', 'VIEWER']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { role: parsed.data.role }
  }).catch(() => null);
  if (!user || user.tenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  return res.json({ ok: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.get('/api/integrations/catalog', authMiddleware, requireRole('ADMIN', 'MANAGER'), (req, res) => {
  return res.json({ ok: true, data: catalog });
});

app.get('/api/integrations', authMiddleware, requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  const integrations = await prisma.tenantIntegration.findMany({
    where: { tenantId: req.tenant.id }
  });
  const response = integrations.map((integration) => {
    const catalogItem = catalog.find((item) => item.provider === integration.provider);
    let config = {};
    try {
      config = decryptJson(integration.configJson);
    } catch (error) {
      config = {};
    }
    return {
      provider: integration.provider,
      isEnabled: integration.isEnabled,
      config: maskSecrets(config, catalogItem?.secretFields || []),
      lastTestStatus: integration.lastTestStatus,
      lastTestMessage: integration.lastTestMessage,
      lastTestAt: integration.lastTestAt
    };
  });
  return res.json({ ok: true, data: response });
});

app.put('/api/integrations/:provider', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const provider = req.params.provider;
  const catalogItem = catalog.find((item) => item.provider === provider);
  if (!catalogItem) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  if (!config.encryptionKey) {
    return res.status(400).json({ ok: false, error: 'ENCRYPTION_KEY_REQUIRED' });
  }
  const payload = req.body || {};
  for (const field of catalogItem.fields) {
    if (field.required && !payload[field.name]) {
      return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: `${field.name} required` });
    }
  }
  const encrypted = encryptJson(payload);
  const integration = await prisma.tenantIntegration.upsert({
    where: { tenantId_provider: { tenantId: req.tenant.id, provider } },
    update: { configJson: encrypted, isEnabled: true },
    create: { tenantId: req.tenant.id, provider, configJson: encrypted, isEnabled: true }
  });
  return res.json({ ok: true, data: { provider: integration.provider, isEnabled: integration.isEnabled } });
});

app.post('/api/integrations/:provider/test', authMiddleware, requireRole('ADMIN'), async (req, res) => {
  const provider = req.params.provider;
  const integration = await prisma.tenantIntegration.findFirst({
    where: { tenantId: req.tenant.id, provider }
  });
  if (!integration) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  let status = 'OK';
  let message = 'Test executed.';
  try {
    const configData = decryptJson(integration.configJson);
    if (provider.startsWith('GOOGLE') && !configData.refreshToken) {
      status = 'NEEDS_OAUTH';
      message = 'Refresh token required.';
    }
  } catch (error) {
    status = 'FAIL';
    message = error.message;
  }
  const updated = await prisma.tenantIntegration.update({
    where: { id: integration.id },
    data: {
      lastTestStatus: status,
      lastTestMessage: message,
      lastTestAt: new Date()
    }
  });
  return res.json({ ok: true, data: { provider: updated.provider, lastTestStatus: updated.lastTestStatus, lastTestMessage: updated.lastTestMessage } });
});

app.post('/api/whatsapp/start', authMiddleware, async (req, res) => {
  const status = await whatsappManager.start(req.tenant.id);
  return res.json({ ok: true, data: { tenantId: req.tenant.id, ...status } });
});

app.post('/api/whatsapp/stop', authMiddleware, async (req, res) => {
  const status = await whatsappManager.stop(req.tenant.id);
  return res.json({ ok: true, data: { tenantId: req.tenant.id, ...status } });
});

app.get('/api/whatsapp/status', authMiddleware, async (req, res) => {
  const status = whatsappManager.getStatus(req.tenant.id);
  return res.json({ ok: true, data: { tenantId: req.tenant.id, ...status } });
});

app.get('/api/whatsapp/config', authMiddleware, async (req, res) => {
  const configData = whatsappManager.getConfig(req.tenant.id);
  return res.json({ ok: true, data: configData });
});

app.put('/api/whatsapp/config', authMiddleware, requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  const schema = z.object({
    autoReplyEnabled: z.boolean(),
    businessHoursStart: z.string(),
    businessHoursEnd: z.string(),
    outOfHoursMessage: z.string(),
    humanHandoffKeyword: z.string(),
    allowlist: z.array(z.string()),
    blocklist: z.array(z.string())
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const updated = whatsappManager.updateConfig(req.tenant.id, parsed.data);
  return res.json({ ok: true, data: updated });
});

app.get('/api/wa/conversations', authMiddleware, async (req, res) => {
  const take = Number(req.query.take || 50);
  const skip = Number(req.query.skip || 0);
  const conversations = await prisma.conversation.findMany({
    where: { tenantId: req.tenant.id },
    orderBy: { lastMessageAt: 'desc' },
    take,
    skip
  });
  return res.json({ ok: true, data: conversations });
});

app.get('/api/wa/conversations/:id/messages', authMiddleware, async (req, res) => {
  const take = Number(req.query.take || 50);
  const skip = Number(req.query.skip || 0);
  const messages = await prisma.message.findMany({
    where: { tenantId: req.tenant.id, conversationId: req.params.id },
    orderBy: { createdAt: 'desc' },
    take,
    skip
  });
  return res.json({ ok: true, data: messages });
});

app.post('/api/wa/conversations/:id/status', authMiddleware, async (req, res) => {
  const schema = z.object({ status: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const conversation = await prisma.conversation.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status }
  }).catch(() => null);
  if (!conversation || conversation.tenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  return res.json({ ok: true, data: conversation });
});

app.post('/api/wa/conversations/:id/send', authMiddleware, async (req, res) => {
  const schema = z.object({ text: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const status = whatsappManager.getStatus(req.tenant.id);
  if (status.status !== 'READY') {
    return res.status(400).json({ ok: false, error: 'WHATSAPP_NOT_READY' });
  }
  const conversation = await prisma.conversation.findFirst({
    where: { id: req.params.id, tenantId: req.tenant.id }
  });
  if (!conversation) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  await prisma.message.create({
    data: {
      tenantId: req.tenant.id,
      conversationId: conversation.id,
      chatId: conversation.chatId,
      direction: 'OUT',
      body: parsed.data.text
    }
  });
  return res.json({ ok: true, data: { sent: true } });
});

app.post('/api/group/tenants', authMiddleware, masterOnly, async (req, res) => {
  const schema = z.object({ tenantId: z.string().min(1), companyName: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const tenant = await prisma.tenant.create({
    data: {
      id: parsed.data.tenantId,
      companyName: parsed.data.companyName,
      isMaster: false,
      parentTenantId: req.tenant.id
    }
  }).catch(() => null);
  if (!tenant) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: 'TENANT_ALREADY_EXISTS' });
  }
  await prisma.tenantSettings.create({
    data: {
      tenantId: tenant.id,
      companyName: tenant.companyName
    }
  });
  return res.json({ ok: true, data: tenant });
});

app.get('/api/group/tenants', authMiddleware, masterOnly, async (req, res) => {
  const tenants = await prisma.tenant.findMany({ where: { parentTenantId: req.tenant.id } });
  return res.json({ ok: true, data: tenants });
});

app.get('/api/group/tenants/:tenantId', authMiddleware, masterOnly, async (req, res) => {
  const tenant = await prisma.tenant.findUnique({ where: { id: req.params.tenantId } });
  if (!tenant || tenant.parentTenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  const settings = await prisma.tenantSettings.findUnique({ where: { tenantId: tenant.id } });
  const admin = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: 'ADMIN' } });
  return res.json({ ok: true, data: { ...tenant, configured: Boolean(settings && admin) } });
});

app.post('/api/group/tenants/:tenantId/admin', authMiddleware, masterOnly, async (req, res) => {
  const schema = z.object({
    name: z.string().min(1),
    email: z.string().email(),
    password: z.string().min(6)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const tenant = await prisma.tenant.findUnique({ where: { id: req.params.tenantId } });
  if (!tenant || tenant.parentTenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: parsed.data.email } },
    update: { name: parsed.data.name, passwordHash, role: 'ADMIN' },
    create: { tenantId: tenant.id, name: parsed.data.name, email: parsed.data.email, passwordHash, role: 'ADMIN' }
  });
  return res.json({ ok: true, data: { id: admin.id, email: admin.email, role: admin.role } });
});

app.post('/api/group/impersonate', authMiddleware, masterOnly, async (req, res) => {
  const schema = z.object({ tenantId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ ok: false, error: 'VALIDATION_ERROR', details: parsed.error.flatten() });
  }
  const tenant = await prisma.tenant.findUnique({ where: { id: parsed.data.tenantId } });
  if (!tenant || tenant.parentTenantId !== req.tenant.id) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }
  const admin = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: 'ADMIN' } });
  if (!admin) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND', details: 'ADMIN_NOT_FOUND' });
  }
  const token = jwt.sign({ userId: admin.id, tenantId: tenant.id }, config.jwtSecret, { expiresIn: '30m' });
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  return res.json({ ok: true, data: { token, tenantId: tenant.id, expiresAt } });
});

app.use((err, req, res, next) => {
  return res.status(500).json({ ok: false, error: 'SERVER_ERROR', details: err.message });
});

module.exports = app;
