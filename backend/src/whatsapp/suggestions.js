const prisma = require('../prisma');

async function buildAiSuggestion(tenantId, message) {
  const integration = await prisma.tenantIntegration.findFirst({
    where: {
      tenantId,
      isEnabled: true,
      provider: { in: ['GROQ', 'OPENAI'] }
    },
    orderBy: { provider: 'asc' }
  });

  if (!integration) {
    return {
      reply: '',
      intent: 'unknown',
      suggestedStatus: 'NOVO',
      needsHuman: true
    };
  }

  return {
    reply: `Obrigado pelo contato! Recebemos sua mensagem: ${message}`,
    intent: 'contato',
    suggestedStatus: 'INTERESSE',
    needsHuman: false
  };
}

module.exports = { buildAiSuggestion };
