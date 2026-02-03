const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const prisma = require('../prisma');
const logger = require('../logger');
const { buildAiSuggestion } = require('../whatsapp/suggestions');

const sessions = new Map();

function defaultConfig() {
  return {
    autoReplyEnabled: false,
    businessHoursStart: '09:00',
    businessHoursEnd: '18:00',
    outOfHoursMessage: 'Estamos fora do horário comercial.',
    humanHandoffKeyword: 'atendente',
    allowlist: [],
    blocklist: []
  };
}

function getStatus(tenantId) {
  const session = sessions.get(tenantId);
  if (!session) {
    return { status: 'STOPPED', qrDataUrl: '', error: '' };
  }
  return session.status;
}

function getConfig(tenantId) {
  const session = sessions.get(tenantId);
  if (!session) {
    return defaultConfig();
  }
  return session.config;
}

function updateConfig(tenantId, config) {
  const session = sessions.get(tenantId);
  if (!session) {
    sessions.set(tenantId, { status: { status: 'STOPPED', qrDataUrl: '', error: '' }, client: null, config });
    return config;
  }
  session.config = config;
  return session.config;
}

async function start(tenantId) {
  let session = sessions.get(tenantId);
  if (session && session.status.status === 'READY') {
    return session.status;
  }

  session = session || { config: defaultConfig() };

  const client = new Client({
    authStrategy: new LocalAuth({ clientId: tenantId })
  });

  session.status = { status: 'STARTING', qrDataUrl: '', error: '' };
  session.client = client;
  sessions.set(tenantId, session);

  client.on('qr', async (qr) => {
    try {
      const dataUrl = await qrcode.toDataURL(qr);
      session.status = { status: 'QR', qrDataUrl: dataUrl, error: '' };
    } catch (error) {
      session.status = { status: 'ERROR', qrDataUrl: '', error: error.message };
    }
  });

  client.on('ready', () => {
    session.status = { status: 'READY', qrDataUrl: '', error: '' };
  });

  client.on('disconnected', (reason) => {
    session.status = { status: 'DISCONNECTED', qrDataUrl: '', error: reason };
  });

  client.on('message', async (message) => {
    try {
      await handleIncomingMessage(tenantId, message, session);
    } catch (error) {
      logger.error({ err: error }, 'WhatsApp message handler failed');
    }
  });

  client.initialize();
  return session.status;
}

async function stop(tenantId) {
  const session = sessions.get(tenantId);
  if (!session) {
    return { status: 'STOPPED', qrDataUrl: '', error: '' };
  }
  if (session.client) {
    await session.client.destroy();
  }
  session.status = { status: 'STOPPED', qrDataUrl: '', error: '' };
  return session.status;
}

function isWithinBusinessHours(config) {
  const now = new Date();
  const [startHour, startMinute] = config.businessHoursStart.split(':').map(Number);
  const [endHour, endMinute] = config.businessHoursEnd.split(':').map(Number);
  const start = new Date(now);
  start.setHours(startHour, startMinute, 0, 0);
  const end = new Date(now);
  end.setHours(endHour, endMinute, 0, 0);
  return now >= start && now <= end;
}

async function handleIncomingMessage(tenantId, message, session) {
  const chatId = message.from;
  const title = message.from;
  const conversation = await prisma.conversation.upsert({
    where: { tenantId_chatId: { tenantId, chatId } },
    update: {
      lastMessageAt: new Date()
    },
    create: {
      tenantId,
      chatId,
      title,
      status: 'NOVO',
      lastMessageAt: new Date()
    }
  });

  await prisma.message.create({
    data: {
      tenantId,
      conversationId: conversation.id,
      chatId,
      direction: 'IN',
      from: message.from,
      to: message.to,
      body: message.body
    }
  });

  const suggestion = await buildAiSuggestion(tenantId, message.body);

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      aiReplyDraft: suggestion.reply,
      aiIntent: suggestion.intent,
      aiSuggestedStatus: suggestion.suggestedStatus,
      aiNeedsHuman: suggestion.needsHuman
    }
  });

  if (!session.config.autoReplyEnabled) {
    return;
  }

  if (session.config.blocklist.includes(chatId)) {
    return;
  }

  if (session.config.allowlist.length > 0 && !session.config.allowlist.includes(chatId)) {
    return;
  }

  if (message.body && message.body.toLowerCase().includes(session.config.humanHandoffKeyword.toLowerCase())) {
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { aiNeedsHuman: true }
    });
    return;
  }

  if (!isWithinBusinessHours(session.config)) {
    if (session.config.outOfHoursMessage) {
      await session.client.sendMessage(chatId, session.config.outOfHoursMessage);
    }
    return;
  }

  if (suggestion.reply && !suggestion.needsHuman) {
    await session.client.sendMessage(chatId, suggestion.reply);
  }
}

module.exports = {
  start,
  stop,
  getStatus,
  getConfig,
  updateConfig
};
