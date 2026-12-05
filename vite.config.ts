import { defineConfig, type Plugin, type Connect } from 'vite';
import react from '@vitejs/plugin-react';

interface CacheEntry {
  expiresAt: number;
  status: number;
  body: string;
}

const enkaCache = new Map<string, CacheEntry>();

function createEnkaProxyMiddleware(): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const url = req.url ?? '';
    const match = /^\/api\/enka\/(\d{9,10})\/?(\?.*)?$/.exec(url);
    if (!match) {
      if (url.startsWith('/api/enka/')) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'UID 格式无效，请输入 9~10 位数字 UID。' }));
        return;
      }
      next();
      return;
    }

    const uid = match[1];
    const now = Date.now();
    const cached = enkaCache.get(uid);
    if (cached && cached.expiresAt > now) {
      res.statusCode = cached.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('X-Enka-Cache', 'HIT');
      res.end(cached.body);
      return;
    }

    try {
      const upstream = await fetch(`https://enka.network/api/uid/${uid}/`, {
        headers: {
          'User-Agent': 'GenshinArtifactOptimizerMVP/0.1 (Local Vite Proxy)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(12000),
      });

      const body = await upstream.text();
      let ttlSeconds = 60;
      if (upstream.ok) {
        try {
          const parsed = JSON.parse(body) as { ttl?: number };
          if (typeof parsed.ttl === 'number' && parsed.ttl > 10) {
            ttlSeconds = Math.min(parsed.ttl, 300);
          }
        } catch {
          // Ignore JSON parse errors for TTL fallback
        }
        enkaCache.set(uid, {
          expiresAt: now + ttlSeconds * 1000,
          status: upstream.status,
          body,
        });
      }

      res.statusCode = upstream.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('X-Enka-Cache', 'MISS');
      res.end(body);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown network error';
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: `无法连接到 Enka.Network（${message}）。请检查网络或改用 GOOD JSON / 内置示例圣遗物库。`,
        }),
      );
    }
  };
}

function enkaProxyPlugin(): Plugin {
  return {
    name: 'enka-network-proxy',
    configureServer(server) {
      server.middlewares.use(createEnkaProxyMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createEnkaProxyMiddleware());
    },
  };
}

export default defineConfig({
  plugins: [react(), enkaProxyPlugin()],
  worker: {
    format: 'es',
  },
});
