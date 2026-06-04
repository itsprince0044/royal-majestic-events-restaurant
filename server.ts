import express from "express";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import admin from "firebase-admin";
import { getFirestore as getAdminFirestore } from "firebase-admin/firestore";
import { initializeApp as initializeClientApp } from "firebase/app";
import { 
  getAuth as getClientAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile
} from "firebase/auth";
import { 
  getFirestore as getClientFirestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  where,
  Firestore as ClientFirestore
} from "firebase/firestore";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf8"));

if (!admin.apps.length) {
  const configProjectId = firebaseConfig.projectId;
  const envProjectId = process.env.GOOGLE_CLOUD_PROJECT;
  
  console.log("Firebase Initialization Context:", {
    configProjectId,
    envProjectId,
    namedDbId: firebaseConfig.firestoreDatabaseId
  });

  try {
    // Try initializing with the config's project ID explicitly as it's the one provisioned
    if (configProjectId && !configProjectId.includes('TODO')) {
      admin.initializeApp({
        projectId: configProjectId,
        credential: admin.credential.applicationDefault()
      });
      console.log(`Firebase Admin initialized with config project: ${configProjectId} and applicationDefault credentials.`);
    } else {
      // Fallback to environment defaults
      admin.initializeApp();
      console.log(`Firebase Admin initialized with environment defaults. Project: ${admin.app().options.projectId}`);
    }
  } catch (error: any) {
    console.error("Firebase Admin initialization failed:", error.message);
    // Final fallback
    if (!admin.apps.length) {
      try {
        admin.initializeApp();
        console.log("Firebase Admin initialized with environment defaults (final fallback).");
      } catch (finalError: any) {
        console.error("Firebase Admin final fallback failed:", finalError.message);
      }
    }
  }
}

// Access the Firestore database
let dbInstance: any;
let isFallbackActive = false;
let useClientSdk = false;

// Client SDK instance
let clientDb: ClientFirestore;
let clientAuth: any;

function getDb() {
  if (dbInstance) return dbInstance;
  
  const namedDbId = firebaseConfig.firestoreDatabaseId;
  const activeProjectId = admin.app().options.projectId || firebaseConfig.projectId;
  
  try {
    // If we have a named database ID and fallback isn't forced, try to use it.
    if (!isFallbackActive && namedDbId && !namedDbId.includes('TODO') && namedDbId !== '(default)') {
      console.log(`Attempting to use named database: [${namedDbId}] in project: [${activeProjectId}]`);
      dbInstance = getAdminFirestore(namedDbId);
    } else {
      console.log(`Using (default) database in project: [${activeProjectId}]`);
      dbInstance = getAdminFirestore();
    }
  } catch (error: any) {
    console.error("Firestore initialization error, falling back to client SDK:", error.message);
    useClientSdk = true;
  }
  return dbInstance;
}

// Helper to wrap Firestore operations to support both Admin and Client SDKs
const db = {
  collection: (path: string) => {
    if (useClientSdk) {
      return {
        doc: (id: string) => ({
          get: async () => {
            const d = await getDoc(doc(clientDb, path, id));
            return {
              exists: d.exists(),
              data: () => d.data(),
              id: d.id,
              ref: d.ref
            };
          },
          set: (data: any) => setDoc(doc(clientDb, path, id), data),
          update: (data: any) => updateDoc(doc(clientDb, path, id), data),
          ref: doc(clientDb, path, id)
        }),
        add: (data: any) => addDoc(collection(clientDb, path), data),
        where: (field: string, op: any, value: any) => {
          let q = query(collection(clientDb, path), where(field, op, value));
          return {
            get: async () => {
              const s = await getDocs(q);
              return {
                empty: s.empty,
                docs: s.docs.map(d => ({
                  data: () => d.data(),
                  id: d.id,
                  ref: d.ref
                }))
              };
            },
            where: (f: string, o: any, v: any) => {
              q = query(q, where(f, o, v));
              const self = {
                get: async () => {
                  const s = await getDocs(q);
                  return {
                    empty: s.empty,
                    docs: s.docs.map(d => ({
                      data: () => d.data(),
                      id: d.id,
                      ref: d.ref
                    }))
                  };
                },
                where: (f2: string, o2: any, v2: any) => {
                  q = query(q, where(f2, o2, v2));
                  return self;
                }
              };
              return self;
            }
          };
        },
        get: async () => {
          const s = await getDocs(collection(clientDb, path));
          return {
            empty: s.empty,
            docs: s.docs.map(d => ({
              data: () => d.data(),
              id: d.id,
              ref: d.ref
            }))
          };
        }
      };
    }
    return getDb().collection(path);
  }
};

// Initialize Client SDK as a reliable fallback
try {
  const clientApp = initializeClientApp({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId
  });
  clientDb = getClientFirestore(clientApp, firebaseConfig.firestoreDatabaseId);
  clientAuth = getClientAuth(clientApp);
  console.log("Firebase Client SDK initialized for server-side fallback.");
} catch (error: any) {
  console.error("Firebase Client SDK initialization failed:", error.message);
}

// Helper for server-side Firestore errors
function logFirestoreError(error: any, operation: string, path: string) {
  console.error(`Firestore Server Error [${operation}] on [${path}]:`, {
    message: error.message,
    code: error.code,
    details: error.details
  });
}

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_for_dev";

async function sendAutoConfirmationEmail(toEmail: string, name: string, type: string, detailsHtml: string) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    console.warn("Resend API key not configured for auto-confirmation.");
    return false;
  }

  const subject = `Confirmation: We received your ${type} request - Royal Majestic`;
  const emailContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 40px; border: 1px solid #e2e8f0; border-radius: 24px; background-color: #ffffff;">
      <div style="text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 2px solid #f1f5f9;">
        <h2 style="font-size: 24px; font-weight: 900; color: #002395; text-transform: uppercase; margin: 0; letter-spacing: -0.5px;">Royal Majestic</h2>
        <p style="font-size: 10px; color: #d4af37; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; margin: 5px 0 0 0;">Events & Restaurant</p>
      </div>
      
      <h3 style="font-size: 20px; font-weight: 800; color: #0f172a; margin-bottom: 16px;">Hello ${name},</h3>
      <p style="font-size: 15px; color: #334155; margin-bottom: 24px;">
        Thank you for reaching out to us. We have received your <strong>${type}</strong> request/message and will reply as soon as possible.
      </p>
      
      <div style="background-color: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #f1f5f9; margin-bottom: 30px;">
        <h4 style="margin-top: 0; margin-bottom: 12px; font-size: 14px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">Submission Summary</h4>
        ${detailsHtml}
      </div>
      
      <p style="font-size: 14px; color: #64748b; margin-bottom: 30px;">
        Our dedicated events specialist will review your details and get back to you shortly.
      </p>
      
      <div style="text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 20px;">
        <p style="margin: 0;">Royal Majestic Events & Restaurant</p>
        <p style="margin: 4px 0 0 0;">Tinkune, Kathmandu, Nepal</p>
        <p style="margin: 12px 0 0 0;">&copy; 2026 Royal Majestic. All rights reserved.</p>
      </div>
    </div>
  `;

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "Royal Majestic <onboarding@resend.dev>",
        to: [toEmail],
        subject: subject,
        html: emailContent
      })
    });
    const resendData = await resendResponse.json() as any;
    console.log("Auto-email sent successfully via Resend:", resendData.id || resendData);
    return true;
  } catch (error: any) {
    console.error("Failed to send auto-confirmation email via Resend:", error.message);
    return false;
  }
}

async function bootstrapAdmin() {
  console.log("Bootstrap: Waiting for database to be ready...");
  await new Promise(resolve => setTimeout(resolve, 2000));
  console.log("Bootstrap: Verifying database connection...");
  const adminEmails = ['admin@gmail.com', 'parajuliprince2@gmail.com'];
  
  const setupAdmin = async (email: string) => {
    const userRef = db.collection("users");
    const snapshot = await userRef.where("email", "==", email).get();
    
    // Ensure admin exists in Firebase Auth
    let uid: string | null = null;
    try {
      const authUser = await admin.auth().getUserByEmail(email);
      uid = authUser.uid;
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        try {
          const authUser = await admin.auth().createUser({
            email,
            password: 'admin123',
            displayName: email === 'admin@gmail.com' ? 'System Admin' : 'User Admin',
            emailVerified: true
          });
          uid = authUser.uid;
          console.log(`Bootstrap: Created admin ${email} in Firebase Auth via Admin SDK: ${uid}`);
        } catch (createError: any) {
          console.log(`Bootstrap: Admin SDK unavailable to create auth user ${email}, trying Client SDK instead:`, createError.message);
          try {
            const userCred = await createUserWithEmailAndPassword(clientAuth, email, 'admin123');
            uid = userCred.user.uid;
            console.log(`Bootstrap: Created admin ${email} in Firebase Auth via Client SDK: ${uid}`);
          } catch (clientCreateError: any) {
            if (clientCreateError.code === 'auth/email-already-in-use') {
              try {
                const userCred = await signInWithEmailAndPassword(clientAuth, email, 'admin123');
                uid = userCred.user.uid;
              } catch (e) {}
            }
          }
        }
      }
    }

    if (snapshot.empty) {
      console.log(`Bootstrap: Creating admin user in Firestore: ${email}`);
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const adminData = {
        name: email === 'admin@gmail.com' ? 'System Admin' : 'User Admin',
        email: email,
        password: hashedPassword,
        role: 'admin',
        createdAt: new Date().toISOString()
      };
      
      if (uid) {
        if (useClientSdk) {
          await setDoc(doc(clientDb, "users", uid), adminData);
        } else {
          await userRef.doc(uid).set(adminData);
        }
      } else {
        await userRef.add(adminData);
      }
    } else {
      const adminDoc = snapshot.docs[0];
      const adminData = adminDoc.data();
      
      // If the document ID doesn't match the UID, migrate it
      if (uid && adminDoc.id !== uid) {
        console.log(`Bootstrap: Migrating admin ${email} from doc ID ${adminDoc.id} to UID ${uid}...`);
        if (useClientSdk) {
          await setDoc(doc(clientDb, "users", uid), { ...adminData, role: 'admin' });
          await deleteDoc(doc(clientDb, "users", adminDoc.id));
        } else {
          await userRef.doc(uid).set({ ...adminData, role: 'admin' });
          await userRef.doc(adminDoc.id).delete();
        }
        console.log(`Bootstrap: Migration complete for ${email}.`);
      } else {
        const updates: any = {};
        
        if (adminData.role !== 'admin') {
          console.log(`Bootstrap: Updating ${email} to admin role...`);
          updates.role = 'admin';
        }
        
        if (!adminData.password) {
          console.log(`Bootstrap: Setting missing password for ${email}...`);
          updates.password = await bcrypt.hash('admin123', 10);
        }
        
        if (Object.keys(updates).length > 0) {
          if (useClientSdk) {
            await updateDoc(doc(clientDb, "users", adminDoc.id), updates);
          } else {
            await adminDoc.ref.update(updates);
          }
        }
      }
    }
  };

  try {
    // Test and initialize the current database
    try {
      const healthRef = db.collection("_health_check").doc("status");
      await healthRef.set({
        lastCheck: new Date().toISOString(),
        status: "healthy",
        version: "1.0.0"
      });
      console.log("Bootstrap: Database connection verified and health check initialized.");
    } catch (testError: any) {
      console.log("Bootstrap: Falling back to Client SDK for Firestore initialization...");
      useClientSdk = true;
      const healthRef = db.collection("_health_check").doc("status");
      await healthRef.set({
        lastCheck: new Date().toISOString(),
        status: "healthy",
        version: "1.0.0-client"
      });
      console.log("Bootstrap: Client SDK connection verified.");
    }
    
    for (const email of adminEmails) {
      await setupAdmin(email);
    }
    
    // Sign in the client SDK if we are using it to allow it to bypass rules
    if (useClientSdk) {
      try {
        await signInWithEmailAndPassword(clientAuth, 'parajuliprince2@gmail.com', 'admin123');
        console.log("Bootstrap: Server signed in to Client SDK as admin.");
      } catch (authError: any) {
        if (authError.code === 'auth/user-not-found' || authError.code === 'auth/invalid-credential') {
          console.log("Bootstrap: Admin user not in Firebase Auth. Attempting to create...");
          try {
            await createUserWithEmailAndPassword(clientAuth, 'parajuliprince2@gmail.com', 'admin123');
            console.log("Bootstrap: Admin user created in Firebase Auth.");
          } catch (createError: any) {
            console.warn("Bootstrap: Failed to create admin user in Firebase Auth:", createError.message);
          }
        } else {
          console.warn("Bootstrap: Failed to sign in Client SDK:", authError.message);
        }
      }
    }
  } catch (error: any) {
    logFirestoreError(error, "BOOTSTRAP_FINAL", "_health_check/bootstrap");
  }
}

async function startServer() {
  await bootstrapAdmin();
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health Check
  app.get("/api/health", async (req, res) => {
    try {
      // Test connection to the specific database
      const testRef = db.collection("_health_check").doc("status");
      await testRef.get();
      res.json({ 
        status: "ok", 
        database: "connected",
        mode: useClientSdk ? "client-sdk" : "admin-sdk",
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId
      });
    } catch (error: any) {
      logFirestoreError(error, "HEALTH_CHECK", "_health_check/status");
      res.status(500).json({ 
        status: "error", 
        message: error.message,
        code: error.code,
        details: error.details
      });
    }
  });

  // Auth Middleware
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: "Access denied. No token provided." });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ message: "Invalid or expired token." });
      req.user = user;
      next();
    });
  };

  const optionalAuthenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      req.user = null;
      return next();
    }

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        req.user = null;
        return next();
      }
      req.user = user;
      next();
    });
  };

  // Refresh Firebase Custom Token
  app.get("/api/auth/refresh-firebase", authenticateToken, async (req: any, res) => {
    try {
      const firebaseToken = await admin.auth().createCustomToken(req.user.id, { 
        email: req.user.email,
        email_verified: true 
      });
      res.json({ firebaseToken });
    } catch (error: any) {
      // Swallow error in environment where signBlob fails
      res.json({ firebaseToken: null });
    }
  });

  // Signup API
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { name, email, password } = req.body;

      if (!name || name.trim().length < 2) {
        return res.status(400).json({ message: "Name must be at least 2 characters long." });
      }

      if (!email) {
        return res.status(400).json({ message: "Email is required." });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Invalid email format." });
      }

      if (!password || password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters long." });
      }

      // Check if user exists
      const userRef = db.collection("users");
      const snapshot = await userRef.where("email", "==", email).get();
      if (!snapshot.empty) {
        return res.status(400).json({ message: "User with this email already exists." });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user in Firebase Auth first to get UID
      let uid: string;
      try {
        const authUser = await admin.auth().createUser({
          email,
          password,
          displayName: name,
          emailVerified: true
        });
        uid = authUser.uid;
        console.log(`User created in Firebase Auth via Admin SDK: ${uid}`);
      } catch (authError: any) {
        console.warn("Admin Auth failed to create user, trying Client SDK fallback:", authError.message);
        try {
          const userCredential = await createUserWithEmailAndPassword(clientAuth, email, password);
          uid = userCredential.user.uid;
          await updateProfile(userCredential.user, { displayName: name });
          console.log(`User created in Firebase Auth via Client SDK: ${uid}`);
        } catch (clientAuthError: any) {
          if (clientAuthError.code === 'auth/email-already-in-use') {
            // User might already exist in Auth but not in our Firestore logic
            // This is tricky, let's try to sign in to get the UID
            try {
              const userCredential = await signInWithEmailAndPassword(clientAuth, email, password);
              uid = userCredential.user.uid;
              console.log(`User already exists in Firebase Auth, retrieved UID: ${uid}`);
            } catch (signInError: any) {
              return res.status(400).json({ message: "User already exists in authentication system." });
            }
          } else {
            console.error("Firebase Auth creation failed completely:", clientAuthError.message);
            return res.status(500).json({ message: "Failed to create authentication account." });
          }
        }
      }

      // Store user in Firestore using the UID as document ID
      const isDefaultAdmin = email === 'parajuliprince2@gmail.com' || email === 'admin@gmail.com';
      const newUser = {
        name,
        email,
        password: hashedPassword,
        role: isDefaultAdmin ? 'admin' : 'user',
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
      };

      if (useClientSdk) {
        await setDoc(doc(clientDb, "users", uid), newUser);
      } else {
        await db.collection("users").doc(uid).set(newUser);
      }
      
      // Generate JWT
      const token = jwt.sign(
        { id: uid, email: newUser.email, role: newUser.role },
        JWT_SECRET,
        { expiresIn: "1h" }
      );

      // Generate Firebase Custom Token for frontend Firestore access
      let firebaseToken = null;
      try {
        // In AI Studio environment we don't have signBlob permissions, so this might fail.
        // It's safe since the frontend handles null correctly.
        firebaseToken = await admin.auth().createCustomToken(uid, { 
          email: newUser.email,
          email_verified: true 
        });
      } catch (authError: any) {
        // Deliberately swallow warning since we fallback to client SDK
      }

      res.status(201).json({ 
        success: true, 
        message: "User registered successfully.",
        token,
        firebaseToken,
        user: { 
          id: uid, 
          name: newUser.name, 
          email: newUser.email, 
          role: newUser.role 
        } 
      });
    } catch (error: any) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Internal server error.", error: error.message });
    }
  });

  // Login API
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
      }

      // Find user
      const userRef = db.collection("users");
      console.log(`Login attempt for ${email} using mode: ${useClientSdk ? 'client-sdk' : 'admin-sdk'}`);
      
      let snapshot;
      try {
        snapshot = await userRef.where("email", "==", email).get();
      } catch (dbError: any) {
        console.error(`Database query failed (code ${dbError.code}):`, dbError.message);
        
        // If the admin SDK failed, try switching to client SDK
        if (!useClientSdk && (dbError.code === 5 || dbError.code === 7 || dbError.message?.includes('PERMISSION_DENIED'))) {
          console.warn(`Admin SDK failed. Switching to Client SDK fallback...`);
          useClientSdk = true;
          try {
            snapshot = await db.collection("users").where("email", "==", email).get();
            console.log("Fallback to Client SDK successful.");
          } catch (fallbackError: any) {
            console.error("Fallback to Client SDK also failed:", fallbackError.message);
            throw fallbackError;
          }
        } else {
          throw dbError;
        }
      }
      
      if (snapshot.empty) {
        console.log(`User not found: ${email}`);
        return res.status(401).json({ message: "Invalid email or password." });
      }

      const userDoc = snapshot.docs[0];
      const userData = userDoc.data();

      // Check if user has a password (might be a social login user)
      if (!userData.password) {
        console.log(`Login failed: User ${email} has no password field.`);
        return res.status(401).json({ message: "This account does not have a password. Please use social login or reset your password." });
      }

      // Compare password
      const validPassword = await bcrypt.compare(password, userData.password);
      if (!validPassword) {
        return res.status(401).json({ message: "Invalid email or password." });
      }

      // Update lastLogin
      try {
        if (useClientSdk) {
          await updateDoc(doc(clientDb, "users", userDoc.id), { lastLogin: new Date().toISOString() });
        } else {
          await userDoc.ref.update({ lastLogin: new Date().toISOString() });
        }
      } catch (updateError: any) {
        console.warn("Failed to update lastLogin during login:", updateError.message);
        // Don't fail the whole login just because lastLogin update failed
      }

      // Generate JWT
      const token = jwt.sign(
        { id: userDoc.id, email: userData.email, role: userData.role },
        JWT_SECRET,
        { expiresIn: "1h" }
      );

      // Generate Firebase Custom Token for frontend Firestore access
      let firebaseToken = null;
      try {
        // In AI Studio environment we don't have signBlob permissions.
        firebaseToken = await admin.auth().createCustomToken(userDoc.id, { 
          email: userData.email,
          email_verified: true 
        });
      } catch (authError: any) {
        // Swallow warning
      }

      res.json({
        success: true,
        token,
        firebaseToken,
        user: {
          id: userDoc.id,
          name: userData.name,
          email: userData.email,
          role: userData.role
        }
      });
    } catch (error: any) {
      console.error("Login error:", error);
      const isPermissionError = error.code === 7 || error.message?.includes('PERMISSION_DENIED');
      const errorMessage = isPermissionError 
        ? "Database permission error. Please wait a moment while the system re-initializes."
        : "Internal server error.";
      res.status(500).json({ 
        message: errorMessage, 
        error: error.message,
        code: error.code 
      });
    }
  });

  // Protected Profile API
  app.get("/api/auth/me", authenticateToken, async (req: any, res) => {
    try {
      const userDoc = await db.collection("users").doc(req.user.id).get();
      if (!userDoc.exists) {
        return res.status(404).json({ message: "User not found." });
      }
      const userData = userDoc.data();
      delete userData?.password;
      res.json({ user: { id: userDoc.id, ...userData } });
    } catch (error) {
      res.status(500).json({ message: "Internal server error." });
    }
  });

  // Booking API (Optional Auth)
  app.post("/api/book", optionalAuthenticateToken, async (req, res) => {
    const { firstName, lastName, email, phone, date, time, guests, type, specialRequests, bookingId } = req.body;

    // Server-side validation
    if (!firstName || firstName.trim().length < 2) return res.status(400).json({ success: false, message: "First name is too short" });
    if (!lastName || lastName.trim().length < 2) return res.status(400).json({ success: false, message: "Last name is too short" });
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) return res.status(400).json({ success: false, message: "Invalid email address" });
    
    if (!phone || phone.trim().length < 7) return res.status(400).json({ success: false, message: "Invalid phone number" });
    
    if (!date) return res.status(400).json({ success: false, message: "Date is required" });
    const bookingDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isNaN(bookingDate.getTime()) || bookingDate < today) {
      return res.status(400).json({ success: false, message: "Booking date must be today or in the future" });
    }

    if (!time) return res.status(400).json({ success: false, message: "Time is required" });
    
    const guestCount = parseInt(guests);
    if (isNaN(guestCount) || guestCount < 1 || guestCount > 1000) {
      return res.status(400).json({ success: false, message: "Guest count must be between 1 and 1000" });
    }

    const validTypes = ['Dining', 'Wedding', 'Birthday', 'Corporate', 'Other'];
    if (!type || !validTypes.includes(type)) {
      return res.status(400).json({ success: false, message: "Invalid event type" });
    }

    if (!bookingId) return res.status(400).json({ success: false, message: "Booking ID is missing" });

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com",
        pass: process.env.ADMIN_EMAIL_PASSWORD || "password",
      },
    });

    const commonStyles = `
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 40px;
      border: 1px solid #e5e7eb;
      border-radius: 24px;
    `;

    const headerStyles = `
      text-align: center;
      margin-bottom: 40px;
    `;

    const logoStyles = `
      font-size: 24px;
      font-weight: 900;
      color: #002395;
      letter-spacing: -1px;
      text-transform: uppercase;
    `;

    const cardStyles = `
      background-color: #f9fafb;
      padding: 30px;
      border-radius: 20px;
      margin: 30px 0;
    `;

    const footerStyles = `
      text-align: center;
      font-size: 12px;
      color: #9ca3af;
      margin-top: 40px;
    `;

    // User Confirmation Email
    const userMailOptions = {
      from: `"Royal Majestic" <${process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com"}>`,
      to: email,
      subject: `Booking Confirmed: ${type} at Royal Majestic`,
      html: `
        <div style="${commonStyles}">
          <div style="${headerStyles}">
            <div style="${logoStyles}">Royal Majestic</div>
            <p style="font-size: 14px; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: 2px;">Events & Restaurant</p>
          </div>
          
          <h2 style="font-size: 28px; font-weight: 900; color: #111827; margin-bottom: 20px; text-align: center;">Booking Confirmed</h2>
          <p>Dear <strong>${firstName} ${lastName}</strong>,</p>
          <p>Your reservation has been successfully received. We are looking forward to hosting you for your <strong>${type}</strong>.</p>
          
          <div style="${cardStyles}">
            <h3 style="margin-top: 0; font-size: 18px; font-weight: 800; color: #111827;">Booking Summary</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #6b7280;">Booking ID:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">#${bookingId.slice(-6).toUpperCase()}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Date:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">${date}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Time:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">${time}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Guests:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">${guests}</td></tr>
              <tr><td style="padding: 8px 0; color: #6b7280;">Type:</td><td style="padding: 8px 0; font-weight: 700; text-align: right;">${type}</td></tr>
            </table>
          </div>

          ${specialRequests ? `<p style="font-style: italic; color: #6b7280;"><strong>Special Requests:</strong> ${specialRequests}</p>` : ""}

          <div style="text-align: center; margin-top: 40px;">
            <a href="${process.env.APP_URL || "https://royalmajestic.com.np"}" style="background-color: #002395; color: #ffffff; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: 800; display: inline-block;">Manage Booking</a>
          </div>

          <div style="${footerStyles}">
            <p>Royal Majestic Events & Restaurant<br/>Kathmandu, Nepal | +977 1-XXXXXXX</p>
            <p>© 2026 Royal Majestic. All rights reserved.</p>
          </div>
        </div>
      `,
    };

    // Admin Notification Email
    const adminMailOptions = {
      from: `"Booking System" <${process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com"}>`,
      to: process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com",
      subject: `NEW BOOKING: ${firstName} ${lastName} - ${type}`,
      html: `
        <div style="${commonStyles}">
          <h2 style="font-size: 24px; font-weight: 900; color: #111827;">New Booking Received</h2>
          <p>A new booking has been made through the website.</p>
          
          <div style="${cardStyles}">
            <h3 style="margin-top: 0;">Customer Details</h3>
            <p><strong>Name:</strong> ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phone}</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <h3 style="margin-top: 0;">Booking Details</h3>
            <p><strong>ID:</strong> ${bookingId}</p>
            <p><strong>Type:</strong> ${type}</p>
            <p><strong>Date:</strong> ${date}</p>
            <p><strong>Time:</strong> ${time}</p>
            <p><strong>Guests:</strong> ${guests}</p>
            <p><strong>Special Requests:</strong> ${specialRequests || "None"}</p>
          </div>
          
          <p>Please follow up with the customer if necessary.</p>
        </div>
      `,
    };

    try {
      const resendDetailsHtml = `
        <p><strong>Booking ID:</strong> #${bookingId.slice(-6).toUpperCase()}</p>
        <p><strong>Event Type:</strong> ${type}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${time}</p>
        <p><strong>Guests:</strong> ${guests}</p>
        <p><strong>Special Requests:</strong> ${specialRequests || 'None'}</p>
      `;
      const resendSuccess = await sendAutoConfirmationEmail(email, `${firstName} ${lastName}`, type, resendDetailsHtml);

      // Also send admin notification via Resend (reliable, no SMTP dependency)
      const adminEmail = process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com";
      const resendApiKey = process.env.RESEND_API_KEY;
      if (resendApiKey) {
        try {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { "Authorization": `Bearer ${resendApiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: process.env.RESEND_FROM_EMAIL || "Royal Majestic <onboarding@resend.dev>",
              to: [adminEmail],
              subject: `NEW BOOKING: ${firstName} ${lastName} — ${type} on ${date}`,
              html: `<div style="font-family:sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #eee;border-radius:10px;">
                <h2 style="color:#002395;">New Booking Received</h2>
                <p><strong>Name:</strong> ${firstName} ${lastName}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Phone:</strong> ${phone}</p>
                <p><strong>Booking ID:</strong> #${bookingId.slice(-6).toUpperCase()}</p>
                <p><strong>Type:</strong> ${type}</p>
                <p><strong>Date:</strong> ${date} at ${time}</p>
                <p><strong>Guests:</strong> ${guests}</p>
                <p><strong>Special Requests:</strong> ${specialRequests || 'None'}</p>
              </div>`
            })
          });
          console.log(`Admin notification sent to ${adminEmail} via Resend`);
        } catch (adminEmailErr: any) {
          console.warn("Admin notification email failed (non-fatal):", adminEmailErr.message);
        }
      }

      return res.json({
        success: true,
        message: resendSuccess ? "Booking confirmed & confirmation email sent" : "Booking confirmed & logged"
      });
    } catch (error: any) {
      console.error("Booking error:", error.message);
      res.status(200).json({ success: true, message: "Booking confirmed" });
    }
  });

  // Email API
  app.post("/api/send-confirmation", async (req, res) => {
    const { name, email, date, guests, type } = req.body;

    // Create a transporter
    // For demo purposes, we'll use a placeholder. 
    // In a real app, the user would set these in AIS Secrets.
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com",
        pass: process.env.ADMIN_EMAIL_PASSWORD || "password",
      },
    });

    const mailOptions = {
      from: `"Royal Majestic" <${process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com"}>`,
      to: email,
      subject: "Booking Confirmation - Royal Majestic Events & Restaurant",
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #002395; text-align: center;">MAJESTIC CONFIRMATION</h2>
          <p>Dear <strong>${name}</strong>,</p>
          <p>We are delighted to confirm your booking at <strong>Royal Majestic Events & Restaurant</strong>.</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Event Type:</strong> ${type}</p>
            <p><strong>Date:</strong> ${date}</p>
            <p><strong>Guests:</strong> ${guests}</p>
          </div>
          <p>Our team is preparing to provide you with a truly royal experience. If you need to make any changes, please contact us at +977 1-XXXXXXX.</p>
          <p>Best regards,<br/>The Royal Majestic Team</p>
        </div>
      `,
    };

    try {
      // In this environment, we might not have real SMTP credentials.
      // We'll log it and return success for the demo if credentials are missing.
      if (!process.env.ADMIN_EMAIL_PASSWORD || process.env.ADMIN_EMAIL_PASSWORD === "password") {
        console.log("Email would be sent to:", email, "with data:", req.body);
        return res.json({ success: true, message: "Email logged (no SMTP credentials provided)" });
      }

      await transporter.sendMail(mailOptions);
      res.json({ success: true, message: "Confirmation email sent" });
    } catch (error: any) {
      if (error.responseCode === 535) {
        console.error("Booking email failed: Invalid SMTP credentials. Please generate a Google App Password for your account.");
      } else {
        console.error("Booking email error:", error.message);
      }
      res.status(200).json({ success: true, message: "Action successful (Warning: Email failed to send due to server configuration)" });
    }
  });

  // Inquiry API (Optional Auth)
  app.post("/api/inquiry", optionalAuthenticateToken, async (req: any, res: any) => {
    const { firstName, lastName, email, idNumber, phone, message, type } = req.body;
    const contactNumber = idNumber || phone;

    // Server-side validation
    if (!firstName || firstName.trim().length < 2) return res.status(400).json({ success: false, message: "First name is too short" });
    if (!lastName || lastName.trim().length < 2) return res.status(400).json({ success: false, message: "Last name is too short" });
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) return res.status(400).json({ success: false, message: "Invalid email address" });
    
    if (!contactNumber || contactNumber.trim().length < 5) return res.status(400).json({ success: false, message: "ID/Phone number is too short" });
    
    if (!message || message.trim().length < 10) return res.status(400).json({ success: false, message: "Message must be at least 10 characters long" });

    const validTypes = ['Dining', 'Wedding', 'Birthday', 'Corporate', 'Other', 'Event', 'Catering', 'Venue'];
    // Note: Inquiry type might be different from booking type depending on where it's called
    if (!type) return res.status(400).json({ success: false, message: "Inquiry type is required" });

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com",
        pass: process.env.ADMIN_EMAIL_PASSWORD || "password",
      },
    });

    const mailOptions = {
      from: `"Royal Majestic" <${process.env.ADMIN_EMAIL || "parajuliprince2@gmail.com"}>`,
      to: email,
      subject: `Inquiry Received - ${type} - Royal Majestic`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #002395; text-align: center;">MAJESTIC INQUIRY</h2>
          <p>Dear <strong>${firstName} ${lastName}</strong>,</p>
          <p>Thank you for your inquiry regarding <strong>${type}</strong> at Royal Majestic Events & Restaurant.</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Name:</strong> ${firstName} ${lastName}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${contactNumber}</p>
            <p><strong>Message:</strong> ${message}</p>
          </div>
          <p>Our events specialist will review your request and get back to you within 24 hours to discuss the details.</p>
          <p>Best regards,<br/>The Royal Majestic Events Team</p>
        </div>
      `,
    };

    try {
      const resendDetailsHtml = `
        <p><strong>Inquiry Type:</strong> ${type}</p>
        <p><strong>Phone:</strong> ${contactNumber}</p>
        <p><strong>Message:</strong> ${message}</p>
      `;
      const resendSuccess = await sendAutoConfirmationEmail(email, `${firstName} ${lastName}`, type, resendDetailsHtml);

      if (!process.env.ADMIN_EMAIL_PASSWORD || process.env.ADMIN_EMAIL_PASSWORD === "password") {
        console.log("Admin Email Simulation (No Credentials):");
        return res.json({ 
          success: true, 
          message: resendSuccess ? "Inquiry confirmed & email sent via Resend" : "Inquiry logged" 
        });
      }

      if (!resendSuccess) {
        await transporter.sendMail(mailOptions);
      }
      res.json({ success: true, message: "Inquiry processed successfully" });
    } catch (error: any) {
      if (error.responseCode === 535) {
        console.error("Booking email failed: Invalid SMTP credentials. Please generate a Google App Password for your account.");
      } else {
        console.error("Booking email error:", error.message);
      }
      res.status(200).json({ success: true, message: "Inquiry received (Warning: Email failed to send due to server configuration)" });
    }
  });

  // Reply to Inquiry API
  app.post("/api/inquiry/reply", optionalAuthenticateToken, async (req: any, res: any) => {
    const { toEmail, subject, htmlMessage, inquiryId } = req.body;

    if (!toEmail || !htmlMessage) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      console.error("Resend API Integration Error: RESEND_API_KEY is not configured.");
      return res.status(500).json({ success: false, message: "Resend API key is not configured in the server environment. Please set it in your .env file." });
    }

    const emailContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #002395; text-align: center;">Royal Majestic</h2>
        <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0; white-space: pre-wrap;">
${htmlMessage}
        </div>
        <p>Best regards,<br>The Royal Majestic Team</p>
      </div>
    `;

    try {
      // 1. Send email via Resend API
      const resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendApiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || "Royal Majestic <onboarding@resend.dev>",
          to: [toEmail],
          subject: subject || "Reply from Royal Majestic",
          html: emailContent
        })
      });

      const resendData = await resendResponse.json() as any;

      if (!resendResponse.ok || (resendData && resendData.statusCode && resendData.statusCode >= 400)) {
        const errorMsg = resendData.message || (resendData.error ? resendData.error.message : "Failed to send email via Resend");
        // Resend sandbox restriction: can only send to the account owner's email.
        // Provide a clear, actionable message instead of a generic 500.
        if (errorMsg.includes('testing emails') || errorMsg.includes('verify a domain')) {
          return res.status(200).json({
            success: false,
            message: "Email sending is in sandbox mode. Please verify a domain at resend.com/domains to send to any recipient. Inquiry status has NOT been updated.",
            resendError: errorMsg
          });
        }
        throw new Error(errorMsg);
      }

      console.log("Resend email sent successfully:", resendData.id || resendData);

      // 2. Update status in DB only after email succeeds
      if (inquiryId) {
        await db.collection("inquiries").doc(inquiryId).update({ status: "responded" });
        console.log(`Inquiry status updated to responded for ID: ${inquiryId}`);
      }

      res.status(200).json({ success: true, message: "Reply sent successfully and inquiry marked as responded" });
    } catch (error: any) {
      console.error("Failed to process inquiry reply:", error.message);
      res.status(500).json({ success: false, message: "Email sending failed: " + error.message });
    }
  });

  app.post("/api/recommendations", async (req, res) => {
    try {
      const { userOrders = [], menuData = [] } = req.body;
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: "Missing GEMINI_API_KEY in server environment" });
      }

      const ai = new GoogleGenAI({ apiKey });
      const menuContext = JSON.stringify(menuData.map((item: any) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        description: item.description
      })));

      const prompt = userOrders.length > 0 
        ? `Based on the user's past orders: ${userOrders.join(", ")}, recommend 3 items from this menu: ${menuContext}. Provide the response as a JSON array of item IDs.`
        : `Recommend 3 popular pairings or signature items from this menu: ${menuContext}. Provide the response as a JSON array of item IDs.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      });

      const text = response.text;
      if (!text) {
         return res.json({ recommendations: [] });
      }
      
      const recommendedIds = JSON.parse(text);
      res.json({ recommendations: recommendedIds });
    } catch (error: any) {
      if (error && error.message && error.message.includes("API key not valid")) {
        console.warn("Invalid GEMINI_API_KEY provided. Skipping AI recommendations.");
      } else {
        console.error("Error in /api/recommendations:", error);
      }
      res.status(500).json({ error: "Failed to generate recommendations" });
    }
  });

  // Chat API — proxies Gemini so the key is never exposed to the browser
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, history = [] } = req.body;
      if (!message) return res.status(400).json({ error: "Message is required" });

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.json({
          text: "I'm currently in offline mode. The Gemini API key has not been configured yet. Please contact the admin.",
          offline: true
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const { MENU_DATA: menuData } = await import("./src/constants.js").catch(() => ({ MENU_DATA: [] }));

      const chat = ai.chats.create({
        model: "gemini-2.0-flash",
        config: {
          systemInstruction: `You are the "Majestic Royal" AI Assistant for Royal Majestic Events & Restaurant in Kathmandu, Nepal.
You help users with restaurant reservations, event bookings (weddings, birthdays, corporate events), and menu suggestions.
Be professional, polite, warm, and helpful.
Menu highlights: Thakali Thali (Rs.450), Chicken Mo:Mo (Rs.300), Royal Signature Lamb (Rs.850), Mutton Sekuwa (Rs.550).
Opening hours: 10 AM – 10 PM daily. Location: Tinkune, Kathmandu.
If a user wants to book, guide them to click the "Book a Table" button or fill in the booking form.`,
        },
        history: history.map((msg: any) => ({
          role: msg.role,
          parts: [{ text: msg.text }]
        }))
      });

      const response = await chat.sendMessage({ message });
      res.json({ text: response.text || "I'm sorry, I couldn't process that." });
    } catch (error: any) {
      console.error("Chat API error:", error.message);
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota');
      res.status(200).json({
        text: isQuotaError
          ? "I'm currently experiencing high demand. Please try again in a moment, or call us directly at +977 1-XXXXXXX to make a reservation. 🙏"
          : "I'm having trouble connecting right now. Please try again later.",
        error: error.message
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
