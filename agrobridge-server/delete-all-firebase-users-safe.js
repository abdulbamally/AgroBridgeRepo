const admin = require('firebase-admin');
const path = require('path');
const readline = require('readline');

  const dotenv = require('dotenv');
    if (dotenv && typeof dotenv.config === 'function') {
    dotenv.config();
  }
// Initialize Firebase Admin SDK
const serviceAccountPath = path.join(__dirname, process.env.FIREBASE_SERVICE_ACCOUNT_KEY || './serviceAccountKey.json');
let raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

try {
    if (!raw) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT_KEY is not defined. Provide it as a JSON string in the environment (FIREBASE_SERVICE_ACCOUNT_KEY) or set FIREBASE_SERVICE_ACCOUNT_PATH to a service account JSON file."
  );
}

raw = raw.trim();
if ((raw.startsWith("'") && raw.endsWith("'")) || (raw.startsWith('"') && raw.endsWith('"'))) {
  raw = raw.slice(1, -1);
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(raw);
} catch (err) {
  console.error('Error parsing Firebase service account JSON. Raw value starts with:', raw.slice(0, 80));
  throw new Error('Invalid JSON in FIREBASE_SERVICE_ACCOUNT_KEY environment variable.');
}
//   const serviceAccount = require(serviceAccountPath); 
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (error) {
  console.error('❌ Failed to load Firebase service account:', error.message);
  console.error('Make sure FIREBASE_CONFIG_PATH is set or serviceAccountKey.json exists in project root');
  process.exit(1);
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const askForConfirmation = (question) => {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer.toLowerCase() === 'yes');
    });
  });
};

const deleteAllUsers = async () => {
  console.log('🔍 Fetching user count from Firebase...\n');
  
  try {
    // First, get the total count
    const firstResult = await admin.auth().listUsers(1);
    console.log(`📊 Total users in Firebase: ${firstResult.users.length} (checking...)`);

    // Ask for confirmation
    const shouldProceed = await askForConfirmation(
      '\n⚠️  WARNING: This will DELETE ALL USERS from your Firebase project permanently!\n' +
      'Are you absolutely sure? Type "yes" to confirm: '
    );

    if (!shouldProceed) {
      console.log('❌ Operation cancelled.');
      rl.close();
      process.exit(0);
    }

    rl.close();

    console.log('\n🗑️  Starting deletion process...\n');
    
    let totalDeleted = 0;
    let pageToken;
    let hasMoreUsers = true;
    let batchNumber = 1;

    while (hasMoreUsers) {
      const result = await admin.auth().listUsers(1000, pageToken);
      
      if (result.users.length === 0) {
        hasMoreUsers = false;
        break;
      }

      console.log(`📦 Batch ${batchNumber}: Found ${result.users.length} users`);

      const deletePromises = result.users.map(user => 
        admin.auth().deleteUser(user.uid)
          .then(() => {
            console.log(`   ✓ ${user.uid} (${user.email || 'no email'})`);
            return 1;
          })
          .catch(error => {
            console.error(`   ✗ ${user.uid}: ${error.message}`);
            return 0;
          })
      );

      const deleteResults = await Promise.all(deletePromises);
      const deletedInBatch = deleteResults.reduce((sum, result) => sum + result, 0);
      totalDeleted += deletedInBatch;

      pageToken = result.pageToken;
      if (!pageToken) {
        hasMoreUsers = false;
      }

      batchNumber++;
    }

    console.log('\n✅ Deletion complete!');
    console.log(`📊 Total users deleted: ${totalDeleted}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    rl.close();
    process.exit(1);
  }
};

deleteAllUsers();
