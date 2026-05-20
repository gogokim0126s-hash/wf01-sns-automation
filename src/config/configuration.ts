export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
  },
  googleSheets: {
    spreadsheetId: process.env.GOOGLE_SHEETS_ID || '1uUIw7N13ZOMSDh1dzhuJWrCky_L6ER0iEMEDzOcgWH0',
    serviceAccountJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
  },
  slack: {
    successWebhook: process.env.SLACK_SUCCESS_WEBHOOK,
    errorWebhook: process.env.SLACK_ERROR_WEBHOOK,
    successChannelId: process.env.SLACK_SUCCESS_CHANNEL_ID || 'C0B57UKRVQ8',
    errorChannelId: process.env.SLACK_ERROR_CHANNEL_ID || 'C0B4H9CNHRS',
    opsChannelId: process.env.SLACK_OPS_CHANNEL_ID || 'C0B479KP811',
    botToken: process.env.SLACK_BOT_TOKEN,
  },
  supabase: {
    url: process.env.SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_KEY,
  },
  cron: {
    inputQueuePollInterval: process.env.CRON_INTERVAL || '*/15 * * * *', // every 15 min
  },
});
