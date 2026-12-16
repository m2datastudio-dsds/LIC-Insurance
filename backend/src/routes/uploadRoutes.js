import express from 'express';
import multer from 'multer';
import { serveDriveFile, uploadProductImage, uploadPropertyMedia } from '../controllers/uploadController.js';
import { authMiddleware, adminMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

const propertyUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 16 },
  fileFilter: (req, file, callback) => callback(null, ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime'].includes(file.mimetype)),
});

router.get('/drive/:fileId', serveDriveFile);
router.post('/product-image', authMiddleware, adminMiddleware, upload.single('image'), uploadProductImage);
router.post('/property-media', authMiddleware, adminMiddleware, propertyUpload.array('media', 16), uploadPropertyMedia);

export default router;
