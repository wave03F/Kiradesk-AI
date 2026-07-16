export default () => ({
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  database: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  s3: {
    endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
    accessKey: process.env.S3_ACCESS_KEY || 'kiradesk',
    secretKey: process.env.S3_SECRET_KEY || 'kiradesk_secret',
    bucket: process.env.S3_BUCKET || 'kiradesk',
    region: process.env.S3_REGION || 'us-east-1',
  },

  // Ticket SLA response targets (in hours) per priority. Overdue tickets are
  // auto-escalated by a scheduled job.
  sla: {
    hours: {
      URGENT: parseInt(process.env.SLA_HOURS_URGENT || '2', 10),
      HIGH: parseInt(process.env.SLA_HOURS_HIGH || '8', 10),
      MEDIUM: parseInt(process.env.SLA_HOURS_MEDIUM || '24', 10),
      LOW: parseInt(process.env.SLA_HOURS_LOW || '72', 10),
    },
  },

  ticket: {
    // Automatically assign new tickets to the least-loaded agent.
    autoAssign: (process.env.TICKET_AUTO_ASSIGN || 'true').toLowerCase() !== 'false',
    // Similarity threshold (0..1) for surfacing duplicate/similar tickets.
    duplicateThreshold: parseFloat(process.env.TICKET_DUPLICATE_THRESHOLD || '0.82'),
  },

  mail: {
    enabled: (process.env.MAIL_ENABLED || 'false').toLowerCase() === 'true',
    host: process.env.SMTP_HOST || 'localhost',
    port: parseInt(process.env.SMTP_PORT || '1025', 10),
    secure: (process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'KiraDesk AI <no-reply@kiradesk.local>',
    appUrl: process.env.APP_URL || process.env.CORS_ORIGIN || 'http://localhost:3000',
  },

  ai: {
    provider: (process.env.AI_PROVIDER || 'openai').toLowerCase(),
    chatModel: process.env.AI_CHAT_MODEL || 'gpt-4o-mini',
    embeddingModel: process.env.AI_EMBEDDING_MODEL || 'text-embedding-3-small',
    embeddingDim: parseInt(process.env.EMBEDDING_DIM || '1536', 10),
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
    },
    kira: {
      baseUrl: process.env.KIRA_BASE_URL || '',
      apiKey: process.env.KIRA_API_KEY || '',
    },
    ollama: {
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      chatModel: process.env.OLLAMA_CHAT_MODEL || 'llama3.1',
      embeddingModel: process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text',
    },
  },
});
