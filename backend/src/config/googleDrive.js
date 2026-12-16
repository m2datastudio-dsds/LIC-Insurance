import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { googleAuth as serviceAccountAuth } from './googleSheets.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const oauthTokenPath = path.resolve(currentDirectory, '../../config/google-oauth-token.json');

function createDriveAuth() {
  const encodedCredentials = process.env.GOOGLE_OAUTH_TOKEN_JSON_BASE64?.trim();
  if (encodedCredentials) {
    const credentials = JSON.parse(Buffer.from(encodedCredentials, 'base64').toString('utf8'));
    const auth = google.auth.fromJSON(credentials);
    auth.scopes = ['https://www.googleapis.com/auth/drive'];
    return auth;
  }

  if (!fs.existsSync(oauthTokenPath)) return serviceAccountAuth;

  const credentials = JSON.parse(fs.readFileSync(oauthTokenPath, 'utf8'));
  const auth = google.auth.fromJSON(credentials);
  auth.scopes = ['https://www.googleapis.com/auth/drive'];
  return auth;
}

export const driveAuth = createDriveAuth();
export default google.drive({ version: 'v3', auth: driveAuth });
