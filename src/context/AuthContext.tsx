import React, { createContext, useContext, useEffect, useState } from 'react';
import { signInWithCustomToken, signOut, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { AuditLogger } from '../utils/AuditLogger';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  photoUrl?: string;
}

interface AuthContextType {
  user: User | null;
  role: string | null;
  isAuthReady: boolean;
  twoFactorVerified: boolean;
  setTwoFactorVerified: (verified: boolean) => void;
  login: (token: string, firebaseToken: string, user: User, password?: string) => Promise<void>;
  signup: (token: string, firebaseToken: string, user: User, password?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [twoFactorVerified, setTwoFactorVerified] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('auth_token');
      const firebaseToken = localStorage.getItem('firebase_token');
      if (token) {
        try {
          // Re-auth with Firebase if token exists
          if (firebaseToken && firebaseToken !== 'null' && firebaseToken !== 'undefined') {
            try {
              await signInWithCustomToken(auth, firebaseToken);
            } catch (fbError: any) {
              console.warn('Firebase Auth with Custom Token failed during init, attempting refresh:', fbError.message);
              
              // If custom token is expired, try to refresh it from our backend
              const refreshResponse = await fetch('/api/auth/refresh-firebase', {
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              });
              
              if (refreshResponse.ok) {
                const { firebaseToken: newToken } = await refreshResponse.json();
                if (newToken) {
                  localStorage.setItem('firebase_token', newToken);
                  await signInWithCustomToken(auth, newToken);
                  console.log('Firebase Auth refreshed successfully');
                } else {
                  // Server cannot issue custom tokens (missing signBlob permission).
                  // Fall through — the JWT-based session still works.
                  localStorage.removeItem('firebase_token');
                  console.warn('Server returned null Firebase token; continuing with JWT-only session.');
                }
              } else {
                console.error('Failed to refresh Firebase token');
              }
            }
          }
          const response = await fetch('/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (response.ok) {
            const data = await response.json();
            setUser(data.user);
            setRole(data.user.role);
          } else {
            localStorage.removeItem('auth_token');
            localStorage.removeItem('firebase_token');
          }
        } catch (error) {
          console.error('Auth check failed:', error);
          // Don't clear token on network error, only on 401/403
        }
      }
      setIsAuthReady(true);
    };
    initAuth();
  }, []);

  const login = async (token: string, firebaseToken: string, userData: User, password?: string) => {
    localStorage.setItem('auth_token', token);
    if (firebaseToken) {
      localStorage.setItem('firebase_token', firebaseToken);
      try {
        await signInWithCustomToken(auth, firebaseToken);
      } catch (error) {
        console.error('Firebase Auth with Custom Token failed:', error);
        // Fallback to email/password if password is provided
        if (password) {
          try {
            await signInWithEmailAndPassword(auth, userData.email, password);
            console.log('Firebase Auth fallback with email/password successful');
          } catch (fallbackError) {
            console.error('Firebase Auth fallback failed:', fallbackError);
          }
        }
      }
    } else if (password) {
      localStorage.removeItem('firebase_token');
      try {
        await signInWithEmailAndPassword(auth, userData.email, password);
        console.log('Firebase Auth direct with email/password successful');
      } catch (error) {
        console.error('Firebase Auth direct failed:', error);
      }
    } else {
      localStorage.removeItem('firebase_token');
    }
    setUser(userData);
    setRole(userData.role);
    
    // Log login activity if not checking init state
    AuditLogger.record('USER_LOGIN', userData.email, 'Auth/Login', 'SUCCESS', `User logged in`);
  };

  const signup = async (token: string, firebaseToken: string, userData: User, password?: string) => {
    localStorage.setItem('auth_token', token);
    if (firebaseToken) {
      localStorage.setItem('firebase_token', firebaseToken);
      try {
        await signInWithCustomToken(auth, firebaseToken);
      } catch (error) {
        console.error('Firebase Auth with Custom Token failed:', error);
        if (password) {
          try {
            await signInWithEmailAndPassword(auth, userData.email, password);
          } catch (fallbackError) {
            console.error('Firebase Auth fallback failed:', fallbackError);
          }
        }
      }
    } else if (password) {
      localStorage.removeItem('firebase_token');
      try {
        await signInWithEmailAndPassword(auth, userData.email, password);
      } catch (error) {
        console.error('Firebase Auth direct failed:', error);
      }
    } else {
      localStorage.removeItem('firebase_token');
    }
    setUser(userData);
    setRole(userData.role);

    AuditLogger.record('SIGNUP', userData.email, 'Auth/Signup', 'SUCCESS', `User signed up`);
  };

  const logout = async () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('firebase_token');
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Firebase SignOut failed:', error);
    }
    setUser(null);
    setRole(null);
    setTwoFactorVerified(false);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      role, 
      isAuthReady, 
      twoFactorVerified, 
      setTwoFactorVerified, 
      login, 
      signup, 
      logout 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
