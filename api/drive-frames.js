function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export default async function handler(req, res) {
  try {
    const folderId = req.query?.folderId || '18EaxlDlWisgVlBgK4HaAtFugnTsIOUpc';
    const driveUrl = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`;
    const upstream = await fetch(driveUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({ error: `Failed to fetch Google Drive folder (${upstream.status})` });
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

    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ folderId, files });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Unknown error' });
  }
}
