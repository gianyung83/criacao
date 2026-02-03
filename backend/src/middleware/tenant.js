const prisma = require('../prisma');

async function tenantMiddleware(req, res, next) {
  if (req.path === '/api/health') {
    return next();
  }

  const tenantId = req.headers['x-tenant-id'];
  if (!tenantId) {
    return res.status(400).json({ ok: false, error: 'TENANT_HEADER_REQUIRED' });
  }

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) {
    return res.status(404).json({ ok: false, error: 'NOT_FOUND' });
  }

  req.tenant = tenant;
  return next();
}

module.exports = tenantMiddleware;
