const config = require('../config');

function masterOnly(req, res, next) {
  if (!req.tenant || !req.tenant.isMaster) {
    return res.status(403).json({ ok: false, error: 'MASTER_ONLY' });
  }
  if (req.user?.role !== 'SUPERADMIN') {
    return res.status(403).json({ ok: false, error: 'FORBIDDEN' });
  }
  const masterKey = req.headers['x-master-key'];
  if (!masterKey || masterKey !== config.masterAdminKey) {
    return res.status(403).json({ ok: false, error: 'MASTER_KEY_REQUIRED' });
  }
  return next();
}

module.exports = masterOnly;
