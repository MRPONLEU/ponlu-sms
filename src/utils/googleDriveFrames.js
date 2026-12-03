/**
 * Google Drive public folder frame loader.
 * Connects to the configured Drive folder so newly uploaded frames appear automatically.
 */

export const DEFAULT_DRIVE_FRAMES_FOLDER_ID = '18EaxlDlWisgVlBgK4HaAtFugnTsIOUpc';
export const DEFAULT_DRIVE_FRAMES_FOLDER_URL =
  'https://drive.google.com/drive/folders/18EaxlDlWisgVlBgK4HaAtFugnTsIOUpc?usp=drive_link';

export const CERT_DRIVE_FRAMES_FOLDER_ID = '16FaxbFPcvizPQMC-TDkt7RqTnmdDUe7Z';
export const CERT_DRIVE_FRAMES_FOLDER_URL =
  'https://drive.google.com/drive/folders/16FaxbFPcvizPQMC-TDkt7RqTnmdDUe7Z?usp=drive_link';

export const CLASS_MGMT_DRIVE_FRAMES_FOLDER_ID = '1o5RtglQP-ksAyZhVxIxzG7XNIb9-WbPN';
export const CLASS_MGMT_DRIVE_FRAMES_FOLDER_URL =
  'https://drive.google.com/drive/folders/1o5RtglQP-ksAyZhVxIxzG7XNIb9-WbPN?usp=drive_link';

export function extractDriveFolderId(input) {
  const raw = String(input || '').trim();
  if (!raw) return DEFAULT_DRIVE_FRAMES_FOLDER_ID;
  const match = raw.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  const idMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];
  return raw;
}

export async function fetchDriveFrames(folderInput = DEFAULT_DRIVE_FRAMES_FOLDER_ID) {
  const folderId = extractDriveFolderId(folderInput);

  // 1. Primary path: local Vite proxy endpoint (no CORS or API key needed)
  try {
    const res = await fetch(`/api/drive-frames?folderId=${encodeURIComponent(folderId)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.files)) {
        return { folderId, files: data.files };
      }
    }
  } catch {
    // Fallback below if running outside Vite dev/preview server
  }

  // 2. Fallback: direct Google Drive API v3 if VITE_GOOGLE_DRIVE_API_KEY is configured
  const apiKey = import.meta.env?.VITE_GOOGLE_DRIVE_API_KEY;
  if (apiKey) {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed = false and mimeType contains 'image/'`);
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType)&orderBy=name&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Google Drive API error (${res.status})`);
    }
    const data = await res.json();
    const files = (data.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      thumbUrl: `https://lh3.googleusercontent.com/d/${encodeURIComponent(f.id)}=w400`,
      imageUrl: `https://drive.google.com/uc?export=view&id=${encodeURIComponent(f.id)}`
    }));
    return { folderId, files };
  }

  throw new Error('មិនអាចទាញបញ្ជីស៊ុមពី Google Drive បានទេ។ សូមប្រាកដថា Folder ត្រូវបានបើកជា Public (Anyone with the link)។');
}
