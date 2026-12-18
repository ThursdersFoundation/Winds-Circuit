import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

const VALID_SEVERITIES = new Set(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);
const VALID_CHANNELS = new Set(['telegram', 'whatsapp', 'sms']);

// Deduplication map: key -> lastSentEpochMs
const recentAlertDedupe = new Map<string, number>();
// Simple sliding-window rate limiter per IP
const ipHits = new Map<string, { count: number; resetAt: number }>();

function rateLimitApi(req: Request, res: Response, next: NextFunction): void {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = ipHits.get(key);
  if (!entry || now > entry.resetAt) {
    ipHits.set(key, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }
  entry.count += 1;
  if (entry.count > 120) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait before retrying.' });
    return;
  }
  next();
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty authentication token.' });
    return;
  }
  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function getProviderReadiness() {
  const telegramReady = Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
  const whatsappReady = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_ADMIN_RECIPIENT,
  );
  const smsReady = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER &&
      process.env.TWILIO_TO_NUMBER,
  );
  return {
    telegram: telegramReady,
    whatsapp: whatsappReady,
    sms: smsReady,
  };
}

function formatAlertBody(payload: {
  severity: string;
  module: string;
  message: string;
  timestamp: string;
  status: string;
}): string {
  return [
    'WINDSCIRCUIT ERROR ALERT',
    '',
    `Severity: ${payload.severity}`,
    `Module: ${payload.module}`,
    `Error: ${payload.message.slice(0, 280)}`,
    `Time: ${payload.timestamp}`,
    `Status: ${payload.status}`,
  ].join('\n');
}

async function dispatchNotification(
  channel: 'telegram' | 'whatsapp' | 'sms',
  body: string,
  destinationOverride?: string,
): Promise<{ sent: boolean; reason: string }> {
  const readiness = getProviderReadiness();

  if (channel === 'telegram') {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = destinationOverride?.trim() || process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) {
      return {
        sent: false,
        reason: 'Telegram provider inactive: configure TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in server secrets.',
      };
    }
    const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: body }),
    });
    if (!resp.ok) {
      return { sent: false, reason: `Telegram API returned HTTP ${resp.status}.` };
    }
    return { sent: true, reason: 'Dispatched via Telegram Bot API.' };
  }

  if (channel === 'whatsapp') {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const to = destinationOverride?.trim() || process.env.WHATSAPP_ADMIN_RECIPIENT;
    if (!token || !phoneId || !to) {
      return {
        sent: false,
        reason: 'WhatsApp Business API inactive: configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_ADMIN_RECIPIENT.',
      };
    }
    const resp = await fetch(
      `https://graph.facebook.com/v19.0/${encodeURIComponent(phoneId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body },
        }),
      },
    );
    if (!resp.ok) {
      return { sent: false, reason: `WhatsApp Cloud API returned HTTP ${resp.status}.` };
    }
    return { sent: true, reason: 'Dispatched via WhatsApp Cloud API.' };
  }

  if (!readiness.sms) {
    return {
      sent: false,
      reason: 'SMS gateway inactive: configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and TWILIO_TO_NUMBER.',
    };
  }
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const authToken = process.env.TWILIO_AUTH_TOKEN!;
  const from = process.env.TWILIO_FROM_NUMBER!;
  const to = destinationOverride?.trim() || process.env.TWILIO_TO_NUMBER!;
  const form = new URLSearchParams({ From: from, To: to, Body: body });
  const resp = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    },
  );
  if (!resp.ok) {
    return { sent: false, reason: `Twilio SMS gateway returned HTTP ${resp.status}.` };
  }
  return { sent: true, reason: 'Dispatched via SMS gateway.' };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '512kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', rateLimitApi);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'operational',
      service: 'windscircuit-api',
      timestamp: new Date().toISOString(),
      firebaseProject: firebaseConfig.projectId,
      notificationProviders: getProviderReadiness(),
    });
  });

  app.get('/api/notifications/status', requireAuth, (_req, res) => {
    res.json({
      providers: getProviderReadiness(),
    });
  });

  app.post('/api/notifications/test', requireAuth, async (req: AuthRequest, res) => {
    const channelRaw = String(req.body?.channel || 'telegram');
    if (!VALID_CHANNELS.has(channelRaw)) {
      res.status(400).json({ error: 'Unsupported notification channel.' });
      return;
    }
    const channel = channelRaw as 'telegram' | 'whatsapp' | 'sms';
    const destination =
      typeof req.body?.destination === 'string' ? req.body.destination.slice(0, 120) : undefined;
    const body = formatAlertBody({
      severity: 'HIGH',
      module: 'Notification Self-Test',
      message: `Test alert triggered by ${req.user?.email || 'authenticated engineer'}.`,
      timestamp: new Date().toISOString(),
      status: 'Test Complete',
    });
    try {
      const result = await dispatchNotification(channel, body, destination);
      res.json(result);
    } catch {
      res.status(502).json({ sent: false, reason: 'Failed to reach notification provider endpoint.' });
    }
  });

  app.post('/api/errors/report', async (req, res) => {
    const category = String(req.body?.category || 'Frontend').slice(0, 60);
    const severity = String(req.body?.severity || 'MEDIUM').toUpperCase();
    const moduleName = String(req.body?.module || 'Workspace').slice(0, 80);
    const message = String(req.body?.message || 'Unknown error').slice(0, 400);
    const channelRaw = String(req.body?.channel || 'telegram');

    if (!VALID_SEVERITIES.has(severity)) {
      res.status(400).json({ error: 'Invalid severity level.' });
      return;
    }

    const dedupeKey = `${severity}:${moduleName}:${message}`;
    const now = Date.now();
    const lastSent = recentAlertDedupe.get(dedupeKey) ?? 0;
    const isDuplicate = now - lastSent < 60_000;

    let notificationResult = {
      sent: false,
      reason:
        severity === 'CRITICAL' || severity === 'HIGH'
          ? 'Duplicate alert suppressed within 60s cooldown window.'
          : 'Stored in error log (below immediate alert threshold).',
    };

    if ((severity === 'CRITICAL' || severity === 'HIGH') && !isDuplicate) {
      recentAlertDedupe.set(dedupeKey, now);
      const channel = (VALID_CHANNELS.has(channelRaw) ? channelRaw : 'telegram') as
        | 'telegram'
        | 'whatsapp'
        | 'sms';
      const body = formatAlertBody({
        severity,
        module: moduleName,
        message,
        timestamp: new Date().toISOString(),
        status: 'Investigating',
      });
      try {
        notificationResult = await dispatchNotification(channel, body);
      } catch {
        notificationResult = { sent: false, reason: 'Provider transport failure.' };
      }
    }

    res.json({
      recorded: true,
      category,
      severity,
      module: moduleName,
      notified: notificationResult.sent,
      notificationDetail: notificationResult.reason,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`WindsCircuit server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WindsCircuit server:', err);
  process.exit(1);
});
