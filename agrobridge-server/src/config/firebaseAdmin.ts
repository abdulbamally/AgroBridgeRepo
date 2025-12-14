import * as admin from 'firebase-admin';
import fs from 'fs';

// Ensure dotenv has been loaded in scripts that import this module directly
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const dotenv = require('dotenv');
  if (dotenv && typeof dotenv.config === 'function') {
    dotenv.config();
  }
} catch (e) {
  // ignore if dotenv isn't available or already loaded
}

// Support multiple ways to supply service account credentials:
// - FIREBASE_SERVICE_ACCOUNT_KEY (JSON string)
// - FIREBASE_SERVICE_ACCOUNT (alias)
// - FIREBASE_SERVICE_ACCOUNT_PATH (path to JSON file)
let raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT;

if (!raw && process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
  try {
    raw = fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, { encoding: 'utf8' });
  } catch (err) {
    // fall through to error below
    console.error('Failed to read FIREBASE_SERVICE_ACCOUNT_PATH file:', err);
  }
}

if (!raw) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT_KEY is not defined. Provide it as a JSON string in the environment (FIREBASE_SERVICE_ACCOUNT_KEY) or set FIREBASE_SERVICE_ACCOUNT_PATH to a service account JSON file."
  );
}

// Trim possible surrounding quotes (some .env editors add single quotes)
raw = raw.trim();
if ((raw.startsWith("'") && raw.endsWith("'")) || (raw.startsWith('"') && raw.endsWith('"'))) {
  raw = raw.slice(1, -1);
}

let serviceAccount: any;
try {
  serviceAccount = JSON.parse(raw);
} catch (err) {
  console.error('Error parsing Firebase service account JSON. Raw value starts with:', raw.slice(0, 80));
  throw new Error('Invalid JSON in FIREBASE_SERVICE_ACCOUNT_KEY environment variable.');
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

export default admin;
    