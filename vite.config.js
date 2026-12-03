import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function attachDriveMiddleware(middlewares) {
  middlewares.use('/api/drive-frames', async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '', 'http://localhost');
      const folderId = reqUrl.searchParams.get('folderId') || '18EaxlDlWisgVlBgK4HaAtFugnTsIOUpc';
      const driveUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`;
      const upstream = await fetch(driveUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0'
        }
      });

      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: `Failed to fetch Google Drive folder (${upstream.status})` }));
        return;
      }

      const html = await upstream.text();
      const entries = [];
      const regex = /id="entry-([^"]+)"[\s\S]*?class="flip-entry-title"[^>]*>([^<]+)</g;
      let match;
      while ((match = regex.exec(html)) !== null) {
        const id = match[1];
        const name = decodeHtmlEntities(match[2].trim());
        if (id && name) {
          entries.push({
            id,
            name,
            thumbUrl: `/api/drive-image?id=${encodeURIComponent(id)}&w=400`,
            imageUrl: `/api/drive-image?id=${encodeURIComponent(id)}`
          });
        }
      }

      const imageEntries = entries.filter((f) => /\.(png|jpe?g|webp|svg|gif|bmp)$/i.test(f.name));
      const files = imageEntries.length > 0 ? imageEntries : entries;

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ folderId, files }));
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Unknown error' }));
    }
  });

  middlewares.use('/api/drive-image', async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '', 'http://localhost');
      const id = reqUrl.searchParams.get('id');
      const w = reqUrl.searchParams.get('w');
      if (!id) {
        res.statusCode = 400;
        res.end('Missing id');
        return;
      }

      const targetUrl = w
        ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${encodeURIComponent(w)}`
        : `https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}`;

      const upstream = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0'
        }
      });

      if (!upstream.ok) {
        res.statusCode = upstream.status;
        res.end(`Failed to fetch Drive image (${upstream.status})`);
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/png';
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.end(buffer);
    } catch (err) {
      res.statusCode = 500;
      res.end(err?.message || 'Failed to proxy image');
    }
  });
}

const googleDriveFramesPlugin = () => ({
  name: 'google-drive-frames-proxy',
  configureServer(server) {
    attachDriveMiddleware(server.middlewares);
  },
  configurePreviewServer(server) {
    attachDriveMiddleware(server.middlewares);
  }
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), googleDriveFramesPlugin()],
  server: {
    port: 5173,
    strictPort: true,
    host: true
  }
})
