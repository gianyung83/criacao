const catalog = [
  {
    provider: 'GROQ',
    displayName: 'Groq',
    fields: [
      { name: 'apiKey', label: 'API Key', type: 'password', required: true },
      { name: 'model', label: 'Model', type: 'text', required: true, defaults: 'llama3-8b-8192' }
    ],
    secretFields: ['apiKey']
  },
  {
    provider: 'OPENAI',
    displayName: 'OpenAI',
    fields: [
      { name: 'apiKey', label: 'API Key', type: 'password', required: true },
      { name: 'model', label: 'Model', type: 'text', required: true, defaults: 'gpt-4o-mini' }
    ],
    secretFields: ['apiKey']
  },
  {
    provider: 'META_WHATSAPP_CLOUD',
    displayName: 'Meta WhatsApp Cloud',
    fields: [
      { name: 'accessToken', label: 'Access Token', type: 'password', required: true },
      { name: 'phoneNumberId', label: 'Phone Number ID', type: 'text', required: true }
    ],
    secretFields: ['accessToken']
  },
  {
    provider: 'SMTP',
    displayName: 'SMTP',
    fields: [
      { name: 'host', label: 'Host', type: 'text', required: true },
      { name: 'port', label: 'Port', type: 'number', required: true },
      { name: 'user', label: 'User', type: 'text', required: true },
      { name: 'password', label: 'Password', type: 'password', required: true }
    ],
    secretFields: ['password']
  },
  {
    provider: 'WEBHOOK',
    displayName: 'Webhook',
    fields: [
      { name: 'url', label: 'URL', type: 'text', required: true }
    ],
    secretFields: []
  },
  {
    provider: 'N8N',
    displayName: 'n8n',
    fields: [
      { name: 'url', label: 'URL', type: 'text', required: true },
      { name: 'apiKey', label: 'API Key', type: 'password', required: true }
    ],
    secretFields: ['apiKey']
  },
  {
    provider: 'ZAPIER',
    displayName: 'Zapier',
    fields: [
      { name: 'webhookUrl', label: 'Webhook URL', type: 'text', required: true }
    ],
    secretFields: []
  },
  {
    provider: 'GOOGLE_CALENDAR',
    displayName: 'Google Calendar',
    fields: [
      { name: 'clientId', label: 'Client ID', type: 'text', required: true },
      { name: 'clientSecret', label: 'Client Secret', type: 'password', required: true },
      { name: 'refreshToken', label: 'Refresh Token', type: 'password', required: false }
    ],
    secretFields: ['clientSecret', 'refreshToken']
  },
  {
    provider: 'GOOGLE_DRIVE',
    displayName: 'Google Drive',
    fields: [
      { name: 'clientId', label: 'Client ID', type: 'text', required: true },
      { name: 'clientSecret', label: 'Client Secret', type: 'password', required: true },
      { name: 'refreshToken', label: 'Refresh Token', type: 'password', required: false }
    ],
    secretFields: ['clientSecret', 'refreshToken']
  },
  {
    provider: 'STRIPE',
    displayName: 'Stripe',
    fields: [
      { name: 'secretKey', label: 'Secret Key', type: 'password', required: true }
    ],
    secretFields: ['secretKey']
  },
  {
    provider: 'SLACK',
    displayName: 'Slack',
    fields: [
      { name: 'token', label: 'Token', type: 'password', required: true }
    ],
    secretFields: ['token']
  },
  {
    provider: 'SENTRY',
    displayName: 'Sentry',
    fields: [
      { name: 'dsn', label: 'DSN', type: 'password', required: true }
    ],
    secretFields: ['dsn']
  }
];

module.exports = catalog;
