import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const storage = getStorage(app);

// Initialize Firestore respecting the named database if provided
let dbInstance;
const namedDbId = (firebaseConfig as any).firestoreDatabaseId;

const firestoreSettings = {
  experimentalForceLongPolling: true,
};

try {
  if (namedDbId && namedDbId !== '(default)') {
    console.log('Attempting to initialize Firestore with named database:', namedDbId);
    dbInstance = initializeFirestore(app, firestoreSettings, namedDbId);
  } else {
    dbInstance = initializeFirestore(app, firestoreSettings);
  }
} catch (error) {
  console.error('Failed to initialize named Firestore, falling back to (default):', error);
  dbInstance = initializeFirestore(app, firestoreSettings);
}

export const db = dbInstance;

// Test connection
async function testConnection(retries = 3) {
  // Wait a bit for the SDK to stabilize
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  console.log(`Testing Firestore connection to database: ${namedDbId || '(default)'} (Attempt ${4 - retries})`);
  try {
    // Try to get a document from the current database
    const testDoc = await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firestore connection test successful:', testDoc.exists());
  } catch (error: any) {
    console.error('Firestore connection test failed:', error);
    
    if (retries > 0) {
      console.log(`Retrying connection test in 3 seconds... (${retries} retries left)`);
      setTimeout(() => testConnection(retries - 1), 3000);
      return;
    }
    
    // If it's a 5 NOT_FOUND, it might be the named database ID is wrong
    if (error.code === 'not-found' || error.message?.includes('NOT_FOUND')) {
      console.warn('Named database not found, please check firebase-applet-config.json');
    }
    
    if (error.message?.includes('the client is offline')) {
      console.error("Firebase configuration error: client is offline. This often means the API key is restricted or the domain is not authorized.");
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    providerInfo: any[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      providerInfo: auth.currentUser?.providerData || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
