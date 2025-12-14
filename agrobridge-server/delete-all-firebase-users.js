const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
const serviceAccountPath = path.join(__dirname, process.env.FIREBASE_CONFIG_PATH || './serviceAccountKey.json');

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} catch (error) {
  console.error('❌ Failed to load Firebase service account:', error.message);
  console.error('Make sure FIREBASE_CONFIG_PATH is set or serviceAccountKey.json exists in project root');
  process.exit(1);
}

const deleteAllUsers = async () => {
  console.log('🔍 Starting to fetch and delete all Firebase users...');
  
  let totalDeleted = 0;
  let pageToken;
  let hasMoreUsers = true;

  try {
    while (hasMoreUsers) {
      // Fetch up to 1000 users at a time
      const result = await admin.auth().listUsers(1000, pageToken);
      
      if (result.users.length === 0) {
        console.log('✅ No more users to delete');
        hasMoreUsers = false;
        break;
      }

      console.log(`📋 Found ${result.users.length} users in this batch`);

      // Delete each user
      const deletePromises = result.users.map(user => 
        admin.auth().deleteUser(user.uid)
          .then(() => {
            console.log(`   ✓ Deleted user: ${user.uid} (${user.email || 'no email'})`);
            return 1;
          })
          .catch(error => {
            console.error(`   ✗ Failed to delete ${user.uid}:`, error.message);
            return 0;
          })
      );

      // Wait for all deletions in this batch
      const deleteResults = await Promise.all(deletePromises);
      const deletedInBatch = deleteResults.reduce((sum, result) => sum + result, 0);
      totalDeleted += deletedInBatch;

      // Check if there are more users
      pageToken = result.pageToken;
      if (!pageToken) {
        hasMoreUsers = false;
      }
    }

    console.log('\n✅ All Firebase users have been deleted!');
    console.log(`📊 Total users deleted: ${totalDeleted}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during deletion process:', error);
    process.exit(1);
  }
};

// Run the deletion
deleteAllUsers();
