import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

async function run() {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  console.log('Config:', {
    projectId: config.projectId,
    databaseId: config.firestoreDatabaseId
  });

  const tests = [
    { name: 'no-args', options: {} },
    { name: 'config-project-app-default', options: { projectId: config.projectId, credential: admin.credential.applicationDefault() } },
    { name: 'config-project-only', options: { projectId: config.projectId } }
  ];

  for (const test of tests) {
    console.log(`\n--- Testing: ${test.name} ---`);
    try {
      const app = admin.initializeApp(test.options, test.name);
      
      // Test named database
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore(app, config.firestoreDatabaseId);
        console.log(`Attempting to get a document from database [${config.firestoreDatabaseId}]...`);
        const doc = await db.collection('test').doc('connection').get();
        console.log(`Success (named)! Document exists: ${doc.exists}`);
      } catch (error: any) {
        console.error(`Error (named):`, error.message);
      }

      // Test default database
      try {
        const { getFirestore } = await import('firebase-admin/firestore');
        const db = getFirestore(app);
        console.log(`Attempting to get a document from database [(default)]...`);
        const doc = await db.collection('test').doc('connection').get();
        console.log(`Success (default)! Document exists: ${doc.exists}`);
      } catch (error: any) {
        console.error(`Error (default):`, error.message);
      }

      await app.delete();
    } catch (error: any) {
      console.error(`Initialization Error (${test.name}):`, error.message);
    }
  }
}

run();
