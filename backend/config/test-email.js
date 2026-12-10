import 'dotenv/config';
import { verifyEmailConnection } from '../src/services/emailService.js';

try {
  await verifyEmailConnection();
  console.log('GoDaddy HTTP email gateway configuration is valid.');
} catch (error) {
  console.error('GoDaddy HTTP email gateway configuration is invalid:', error.message);
  process.exit(1);
}
