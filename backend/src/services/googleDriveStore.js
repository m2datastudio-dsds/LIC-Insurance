import { Readable } from 'node:stream';
import drive from '../config/googleDrive.js';

function getFolderId() {
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;
  if (!folderId) throw new Error('GOOGLE_DRIVE_FOLDER_ID is missing');
  return folderId;
}

export async function uploadToGoogleDrive(file) {
  const created = await drive.files.create({
    supportsAllDrives: true,
    requestBody: {
      name: `${Date.now()}-${file.originalname}`,
      parents: [getFolderId()],
    },
    media: {
      mimeType: file.mimetype,
      body: Readable.from(file.buffer),
    },
    fields: 'id,name,mimeType',
  });

  const fileId = created.data.id;
  if (!fileId) throw new Error('Google Drive did not return a file ID');

  await drive.permissions.create({
    fileId,
    supportsAllDrives: true,
    requestBody: { role: 'reader', type: 'anyone' },
  });

  const type = file.mimetype.startsWith('video/') ? 'video' : 'image';
  // Serve Drive media through our own API. Direct drive.google.com links can
  // return an HTML interstitial or refuse embedding even when a file is public.
  const url = `/api/uploads/drive/${fileId}`;

  return { fileId, url, type, name: created.data.name };
}

export async function deleteFromGoogleDrive(fileId) {
  if (!fileId) return;
  await drive.files.delete({ fileId, supportsAllDrives: true });
}
