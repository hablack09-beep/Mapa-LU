import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT']) || 3000;

app.use(express.json({ limit: '1mb' }));

// Ephemeral fallback secret per process when ADMIN_SESSION_SECRET is not provided
const SESSION_SECRET =
  process.env['ADMIN_SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

const DEFAULT_ADMIN_SALT = '02ab219e9c7d72dcbf17c891979cdb83';
const DEFAULT_ADMIN_SCRYPT_HEX =
  '30c0aa73c9d2e864ec82e1cbde0d0d9f47607d225416253d8f6296f1340aefc82bd132cd2e80d8745664fae086649e15e8b8d20a9f9bcf15919722d59107f467';

function verifyAdminPassword(candidate: string): boolean {
  const configured = process.env['ADMIN_PASSWORD'];
  if (configured && configured.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(configured).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const derived = crypto.scryptSync(candidate, DEFAULT_ADMIN_SALT, 64);
  const expected = Buffer.from(DEFAULT_ADMIN_SCRYPT_HEX, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours
    }),
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Accés denegat: cal activar el mode Admin.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Sessió d’Admin invàlida o caducada.' });
    return;
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/admin/login', (req, res) => {
  const body = req.body as Record<string, unknown>;
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!password) {
    res.status(400).json({ error: 'Introdueix la contrasenya d’Admin.' });
    return;
  }

  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: 'Contrasenya incorrecta.' });
    return;
  }

  const token = signAdminToken();
  res.json({ ok: true, token });
});

app.delete('/api/maps/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Identificador de mapa invàlid.' });
    return;
  }

  const supabaseUrl = (process.env['VITE_SUPABASE_URL'] ?? '').trim();
  const supabaseKey = (
    process.env['SUPABASE_SERVICE_ROLE_KEY'] ||
    process.env['VITE_SUPABASE_ANON_KEY'] ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    res.status(500).json({
      error: 'Falta configurar les variables de connexió de Supabase al servidor.',
    });
    return;
  }

  try {
    const supabaseServer = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabaseServer
      .from('mapes')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) {
      console.error('Supabase delete error:', error);
      res.status(500).json({
        error:
          'No s’ha pogut esborrar el mapa a Supabase. Comprova que SUPABASE_SERVICE_ROLE_KEY estigui configurat o que les polítiques RLS permetin l’esborrat.',
      });
      return;
    }

    if (!data || data.length === 0) {
      res.status(404).json({ error: 'No s’ha trobat el mapa a la base de dades.' });
      return;
    }

    res.json({ ok: true, id });
  } catch (err: unknown) {
    console.error('Unexpected delete error:', err);
    res.status(500).json({ error: 'Error intern en esborrar el mapa.' });
  }
});

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
