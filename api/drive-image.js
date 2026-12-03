export default async function handler(req, res) {
  try {
    const id = req.query?.id;
    const w = req.query?.w;
    if (!id) {
      res.status(400).send('Missing id');
      return;
    }

    const targetUrl = w
      ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${encodeURIComponent(w)}`
      : `https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}`;

    const upstream = await fetch(targetUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });

    if (!upstream.ok) {
      res.status(upstream.status).send(`Failed to fetch Drive image (${upstream.status})`);
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'image/png';
    const arrayBuffer = await upstream.arrayBuffer();
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    res.status(500).send(err?.message || 'Image proxy error');
  }
}
