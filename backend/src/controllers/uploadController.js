import { deleteFromGoogleDrive, uploadToGoogleDrive } from '../services/googleDriveStore.js';
import drive from '../config/googleDrive.js';

const driveFileIdPattern = /^[A-Za-z0-9_-]+$/;

function responseHeader(headers, name) {
  return headers?.get?.(name) ?? headers?.[name] ?? headers?.[name.toLowerCase()];
}

export const serveDriveFile = async (req, res) => {
  const { fileId } = req.params;
  if (!driveFileIdPattern.test(fileId)) {
    return res.status(400).json({ success: false, message: 'Invalid Google Drive file ID.' });
  }

  try {
    const metadata = await drive.files.get({
      fileId,
      fields: 'name,mimeType,size',
      supportsAllDrives: true,
    });
    const range = req.headers.range;
    const response = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream', headers: range ? { Range: range } : undefined }
    );

    res.status(response.status);
    res.setHeader('Content-Type', metadata.data.mimeType || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Accept-Ranges', responseHeader(response.headers, 'accept-ranges') || 'bytes');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(metadata.data.name || fileId)}"`);
    for (const header of ['content-length', 'content-range']) {
      const value = responseHeader(response.headers, header);
      if (value) res.setHeader(header, value);
    }
    if (!responseHeader(response.headers, 'content-length') && metadata.data.size && !range) {
      res.setHeader('Content-Length', metadata.data.size);
    }
    response.data.on('error', (error) => res.destroy(error));
    return response.data.pipe(res);
  } catch (error) {
    const status = error.response?.status === 404 ? 404 : 502;
    return res.status(status).json({ success: false, message: 'Unable to load Google Drive media.' });
  }
};

async function uploadFiles(files) {
  const uploaded = [];
  try {
    for (const file of files) uploaded.push(await uploadToGoogleDrive(file));
    return uploaded;
  } catch (error) {
    await Promise.allSettled(uploaded.map((file) => deleteFromGoogleDrive(file.fileId)));
    throw error;
  }
}

export const uploadProductImage = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Please select an image file.' });
  try {
    const image = await uploadToGoogleDrive(req.file);
    return res.status(201).json({ success: true, message: 'Image uploaded successfully', data: { imageUrl: image.url, fileId: image.fileId } });
  } catch (error) {
    console.error('Google Drive product image upload failed:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to upload image to Google Drive.', details: error.message });
  }
};

export const uploadPropertyMedia = async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ success: false, message: 'Please select photo or video files.' });
  try {
    const media = await uploadFiles(req.files);
    return res.status(201).json({ success: true, message: 'Media uploaded successfully', data: media });
  } catch (error) {
    console.error('Google Drive property media upload failed:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to upload media to Google Drive.', details: error.message });
  }
};
