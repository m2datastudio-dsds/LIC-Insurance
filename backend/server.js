import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Always load backend/.env, regardless of the directory used to start Node.
// Host-provided environment variables keep priority over values in this file.
const backendDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(backendDirectory, '.env') });

// Import the application only after environment variables are available because
// route dependencies initialise the Google Sheets client during module loading.
const { default: app } = await import('./src/app.js');

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const sheetId = process.env.GOOGLE_SHEET_ID || '';
let googleIdentity = 'OAuth token file';

if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64) {
  try {
    const credentials = JSON.parse(
      Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON_BASE64, 'base64').toString('utf8')
    );
    googleIdentity = credentials.client_email || 'service account (email unavailable)';
  } catch {
    googleIdentity = 'invalid GOOGLE_SERVICE_ACCOUNT_JSON_BASE64';
  }
}

app.listen(PORT, HOST, () => {
  console.log(`LIC Agent backend listening on ${HOST}:${PORT}`);
  console.log(`Google Sheet: ${sheetId || 'not configured'}`);
  console.log(`Google identity: ${googleIdentity}`);
});
