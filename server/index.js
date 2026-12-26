import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// ============================================================================
// Configuration & Validation Helpers (Exported for unit tests)
// ============================================================================

export const ALLOWED_SERVICES = [
  'Website Design & Development',
  '3D Website Experience',
  'E-commerce Development',
  'Digital Marketing',
  'SEO & Branding',
  'AI Solutions',
  'Custom Software',
  'Other',
];

export const ALLOWED_STATUSES = ['New', 'Contacted', 'In Progress', 'Completed'];

export const SESSION_COOKIE = 'nexo_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export const enquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  company: z.string().trim().min(2, 'Please enter your business or company name.').max(160),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  whatsapp: z
    .string()
    .trim()
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return /^[+\d\s\-()]{7,24}$/.test(val) && digits.length >= 7 && digits.length <= 15;
    }, 'Please enter a valid phone / WhatsApp number.'),
  service: z.enum(ALLOWED_SERVICES, {
    errorMap: () => ({ message: 'Please select a valid service.' }),
  }),
  budget: z.string().trim().max(120).optional().default(''),
  timeline: z.string().trim().min(2, 'Please select a project timeline.').max(120),
  description: z
    .string()
    .trim()
    .min(12, 'Please share a brief description (at least 12 characters).')
    .max(4000),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum(ALLOWED_STATUSES, {
    errorMap: () => ({ message: 'Invalid status value.' }),
  }),
});

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeSearch(input) {
  return String(input ?? '')
    .replace(/[%_,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export function verifyPasswordTimingSafe(candidate, expected) {
  if (!candidate || !expected) return false;
  const h1 = crypto.createHash('sha256').update(String(candidate)).digest();
  const h2 = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(h1, h2);
}

export function signSessionToken(secret) {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed?.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function isUuid(val) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(val ?? '')
  );
}

// ============================================================================
// Express Server Factory
// ============================================================================

export function createApp(env = process.env) {
  const app = express();
  app.set('trust proxy', 1);

  const PORT = Number(env.PORT) || 4000;
  const isProd = env.NODE_ENV === 'production';
  const allowedOrigins = (env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const supabaseUrl = (env.SUPABASE_URL || '').trim();
  const supabaseServiceKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const supabase =
    supabaseUrl && supabaseServiceKey
      ? createClient(supabaseUrl, supabaseServiceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : null;

  const resendKey = (env.RESEND_API_KEY || '').trim();
  const resend = resendKey ? new Resend(resendKey) : null;
  const emailFrom = (env.EMAIL_FROM || 'NEXO X <onboarding@resend.dev>').trim();
  const notificationTo = (env.NOTIFICATION_TO || 'senveerraj702@gmail.com').trim();
  const adminPassword = (env.ADMIN_PASSWORD || '').trim();
  const sessionSecret = (env.SESSION_SECRET || '').trim();

  const authConfigured = Boolean(adminPassword && sessionSecret.length >= 16);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (!cleanOrigin || allowedOrigins.includes(cleanOrigin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '64kb' }));

  const submitLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, message: 'Too many enquiry submissions. Please try again later.' },
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 8,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, message: 'Too many login attempts. Please wait before trying again.' },
  });

  const requireAdmin = (req, res, next) => {
    if (!authConfigured) {
      return res.status(503).json({
        ok: false,
        message: 'Admin authentication is not configured on the server (set ADMIN_PASSWORD and SESSION_SECRET).',
      });
    }
    const cookies = parseCookies(req.headers.cookie);
    if (!verifySessionToken(cookies[SESSION_COOKIE], sessionSecret)) {
      return res.status(401).json({ ok: false, message: 'Authentication required.' });
    }
    return next();
  };

  // Truthful health & configuration report (booleans only, zero secrets)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      supabaseConfigured: Boolean(supabase),
      emailConfigured: Boolean(resend),
      adminConfigured: authConfigured,
      notificationRecipient: notificationTo,
      port: PORT,
    });
  });

  // Helper: Reliable async email notification with retry + truthful DB status tracking
  const dispatchNotificationWithRetry = async ({ insertedId, createdAt, input, normalizedEmail }) => {
    let notificationSent = false;
    let notificationError = null;

    if (!resend) {
      notificationError = 'RESEND_API_KEY is not configured on the server.';
    } else {
      const textBody = [
        `New Project Enquiry — NEXO X`,
        ``,
        `ID: ${insertedId}`,
        `Submitted: ${createdAt}`,
        `Name: ${input.fullName}`,
        `Company: ${input.company}`,
        `Email: ${normalizedEmail}`,
        `Phone / WhatsApp: ${input.whatsapp}`,
        `Service: ${input.service}`,
        `Budget: ${input.budget || 'Not specified'}`,
        `Timeline: ${input.timeline}`,
        ``,
        `Description:`,
        input.description,
      ].join('\n');

      const htmlBody = `
        <div style="background:#050507;color:#f4f5f7;font-family:'DM Sans',Inter,Arial,sans-serif;padding:32px;border:1px solid #222;border-radius:12px;max-width:600px;">
          <p style="font-size:12px;font-weight:500;color:#9ea5b2;margin:0 0 8px;">NEXO X · New Enquiry</p>
          <h2 style="margin:0 0 20px;font-weight:600;color:#ffffff;">${escapeHtml(input.company)} — ${escapeHtml(input.service)}</h2>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Name</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.fullName)}</td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Company</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.company)}</td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Email</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;"><a href="mailto:${escapeHtml(normalizedEmail)}" style="color:#d8dce3;">${escapeHtml(normalizedEmail)}</a></td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">WhatsApp</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.whatsapp)}</td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Service</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.service)}</td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Budget</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.budget || 'Not specified')}</td></tr>
            <tr><td style="padding:8px 0;color:#8e94a0;border-bottom:1px solid #1a1d24;">Timeline</td><td style="padding:8px 0;color:#f4f5f7;border-bottom:1px solid #1a1d24;">${escapeHtml(input.timeline)}</td></tr>
          </table>
          <p style="font-size:12px;font-weight:500;color:#9ea5b2;margin:22px 0 8px;">Project Description</p>
          <p style="margin:0;line-height:1.65;color:#dfe3ea;white-space:pre-wrap;">${escapeHtml(input.description)}</p>
        </div>
      `;

      const maxAttempts = 2;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          const { error: sendErr } = await resend.emails.send({
            from: emailFrom,
            to: [notificationTo],
            replyTo: normalizedEmail,
            subject: `New NEXO X Enquiry — ${input.company} (${input.service})`,
            text: textBody,
            html: htmlBody,
          });
          if (!sendErr) {
            notificationSent = true;
            notificationError = null;
            break;
          }
          notificationError = sendErr.message || 'Email provider rejected the message.';
          console.error(`[email:attempt-${attempt}]`, notificationError);
        } catch (emailErr) {
          notificationError = emailErr?.message || 'Unexpected email delivery error.';
          console.error(`[email:attempt-${attempt}]`, notificationError);
        }

        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 750 * attempt));
        }
      }
    }

    try {
      const { error: updErr } = await supabase
        .from('enquiries')
        .update({
          notification_sent: notificationSent,
          notification_error: notificationError,
        })
        .eq('id', insertedId);
      if (updErr) {
        console.error('[email:status-update]', updErr.message);
      }
    } catch (err) {
      console.error('[email:status-update:exception]', err?.message || err);
    }

    if (!notificationSent && notificationError) {
      console.error(`[email:notification:failed] id=${insertedId} reason=${notificationError}`);
    }
  };

  // Public Enquiry Submission (Fast DB-first path + async email notification)
  app.post('/api/enquiries', submitLimiter, async (req, res) => {
    if (!supabase) {
      return res.status(503).json({
        ok: false,
        message:
          'Database is not connected yet. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server.',
      });
    }

    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        message: 'Validation failed. Please review your enquiry details.',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const input = parsed.data;
    const normalizedEmail = input.email.toLowerCase();
    const tStart = performance.now();

    try {
      // Only perform a pre-SELECT duplicate check when no idempotencyKey is supplied;
      // browser submissions carry a unique idempotencyKey enforced atomically by Postgres UNIQUE (23505).
      if (!input.idempotencyKey) {
        const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
        const { data: recentMatch } = await supabase
          .from('enquiries')
          .select('id')
          .ilike('email', normalizedEmail)
          .eq('service', input.service)
          .eq('description', input.description)
          .gte('created_at', twoMinutesAgo)
          .limit(1);

        if (recentMatch && recentMatch.length > 0) {
          return res.status(409).json({
            ok: false,
            code: 'DUPLICATE_ENQUIRY',
            message: 'A matching enquiry was just submitted. Please wait before resending.',
          });
        }
      }

      // Single atomic Supabase INSERT on the critical path
      const { data: inserted, error: insertError } = await supabase
        .from('enquiries')
        .insert({
          name: input.fullName,
          company: input.company,
          email: normalizedEmail,
          phone: input.whatsapp,
          service: input.service,
          budget: input.budget || null,
          timeline: input.timeline,
          description: input.description,
          status: 'New',
          notification_sent: false,
          idempotency_key: input.idempotencyKey || null,
        })
        .select('id, created_at, status')
        .single();

      const dbMs = Number((performance.now() - tStart).toFixed(1));
      res.setHeader('Server-Timing', `db;dur=${dbMs}`);

      if (insertError) {
        if (insertError.code === '23505') {
          return res.status(409).json({
            ok: false,
            code: 'DUPLICATE_ENQUIRY',
            message: 'This enquiry has already been saved.',
          });
        }
        console.error('[supabase:insert]', insertError.message);
        return res.status(500).json({
          ok: false,
          message: 'Failed to save your enquiry to the database. Please try again.',
        });
      }

      // Return HTTP 201 immediately after Supabase confirms save!
      res.status(201).json({
        ok: true,
        id: inserted.id,
        status: inserted.status,
        createdAt: inserted.created_at,
        notificationQueued: Boolean(resend),
        notificationSent: false,
        dbMs,
      });

      // Dispatch email notification asynchronously with retry + DB error logging
      setImmediate(() => {
        dispatchNotificationWithRetry({
          insertedId: inserted.id,
          createdAt: inserted.created_at,
          input,
          normalizedEmail,
        });
      });
      return undefined;
    } catch (err) {
      console.error('[enquiries:post]', err?.message || err);
      return res.status(500).json({
        ok: false,
        message: 'An unexpected server error occurred. Please try again.',
      });
    }
  });

  // Admin Login / Logout / Session
  app.post('/api/admin/login', loginLimiter, (req, res) => {
    if (!authConfigured) {
      return res.status(503).json({
        ok: false,
        message: 'Admin login unavailable: configure ADMIN_PASSWORD and SESSION_SECRET on the server.',
      });
    }
    const candidate = String(req.body?.password || '');
    if (!verifyPasswordTimingSafe(candidate, adminPassword)) {
      return res.status(401).json({ ok: false, message: 'Incorrect password.' });
    }
    const token = signSessionToken(sessionSecret);
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      maxAge: SESSION_TTL_MS,
      path: '/',
    });
    return res.json({ ok: true });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/session', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const authenticated = authConfigured && verifySessionToken(cookies[SESSION_COOKIE], sessionSecret);
    res.json({
      ok: true,
      authenticated,
      adminConfigured: authConfigured,
      supabaseConfigured: Boolean(supabase),
      emailConfigured: Boolean(resend),
    });
  });

  // List & Search Enquiries (Protected)
  app.get('/api/admin/enquiries', requireAdmin, async (req, res) => {
    if (!supabase) {
      return res.status(503).json({
        ok: false,
        message: 'Supabase is not configured on the server.',
      });
    }

    const statusFilter = String(req.query.status || '').trim();
    const search = sanitizeSearch(req.query.search || '');

    try {
      let query = supabase
        .from('enquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter && ALLOWED_STATUSES.includes(statusFilter)) {
        query = query.eq('status', statusFilter);
      }

      if (search) {
        const pattern = `%${search}%`;
        query = query.or(
          `name.ilike.${pattern},company.ilike.${pattern},email.ilike.${pattern},phone.ilike.${pattern},service.ilike.${pattern},description.ilike.${pattern}`
        );
      }

      const { data: rows, error } = await query;
      if (error) {
        console.error('[supabase:list]', error.message);
        return res.status(500).json({ ok: false, message: 'Failed to load enquiries.' });
      }

      // Summary counts across all rows
      const { data: allStatuses } = await supabase.from('enquiries').select('status');
      const counts = { total: 0, New: 0, Contacted: 0, 'In Progress': 0, Completed: 0 };
      if (allStatuses) {
        counts.total = allStatuses.length;
        for (const r of allStatuses) {
          if (counts[r.status] !== undefined) counts[r.status] += 1;
        }
      }

      return res.json({ ok: true, counts, enquiries: rows || [] });
    } catch (err) {
      console.error('[admin:list]', err?.message || err);
      return res.status(500).json({ ok: false, message: 'Unexpected error loading enquiries.' });
    }
  });

  // Update Enquiry Status (Protected)
  app.patch('/api/admin/enquiries/:id', requireAdmin, async (req, res) => {
    if (!supabase) {
      return res.status(503).json({ ok: false, message: 'Supabase is not configured.' });
    }
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ ok: false, message: 'Invalid enquiry ID.' });
    }
    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, message: 'Invalid status value.' });
    }

    const { data, error } = await supabase
      .from('enquiries')
      .update({ status: parsed.data.status })
      .eq('id', id)
      .select('id, status, updated_at')
      .single();

    if (error) {
      console.error('[supabase:update]', error.message);
      return res.status(500).json({ ok: false, message: 'Failed to update enquiry status.' });
    }
    return res.json({ ok: true, enquiry: data });
  });

  // Delete Enquiry (Protected)
  app.delete('/api/admin/enquiries/:id', requireAdmin, async (req, res) => {
    if (!supabase) {
      return res.status(503).json({ ok: false, message: 'Supabase is not configured.' });
    }
    const { id } = req.params;
    if (!isUuid(id)) {
      return res.status(400).json({ ok: false, message: 'Invalid enquiry ID.' });
    }
    const { error } = await supabase.from('enquiries').delete().eq('id', id);
    if (error) {
      console.error('[supabase:delete]', error.message);
      return res.status(500).json({ ok: false, message: 'Failed to delete enquiry.' });
    }
    return res.json({ ok: true });
  });

  // Explicit JSON 404 for unknown API paths (avoids confusing HTML error responses)
  app.use('/api', (req, res) => {
    res.status(404).json({
      ok: false,
      message: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  return app;
}

// Start standalone when invoked directly (`node index.js` or `node "c:\Nexo X\server\index.js"`)
const isDirectRun =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 4000;
  const host = '0.0.0.0';
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`NEXO X API listening on http://${host}:${port}`);
  });
}

