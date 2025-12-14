import { createContext, useContext, useEffect, useState, useRef } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signOut, User as FirebaseUser, signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { apiService, handleApiCall } from "../../src/lib/api";


const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string; // ADMIN, FARMER, INVESTOR, etc.
}

export const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// localStorage keys
const STORAGE_KEYS = {
  TOKEN: 'agro_auth_token',
  PROFILE: 'agro_user_profile',
  TOKEN_EXPIRY: 'agro_token_expiry',
};

interface AuthContextType {
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  token: string;
  signInWithEmail: (email: string, password: string) => Promise<UserProfile | null>;
  // Sign in using a Firebase custom token returned by the backend
  signInWithToken?: (customToken: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  signAdmin: (data: any) => Promise<UserProfile | null>;
  isOnline: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [userProfile, setProfile] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const tokenRefreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const clearError = () => setError(null);

  // Persist token and profile to localStorage
  const persistAuthData = (newToken: string, newProfile: UserProfile | null) => {
    if (newToken) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, newToken);
      // Token expires in ~1 hour, set expiry to 55 minutes for refresh safety
      const expiryTime = Date.now() + 55 * 60 * 1000;
      localStorage.setItem(STORAGE_KEYS.TOKEN_EXPIRY, expiryTime.toString());
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.TOKEN_EXPIRY);
    }

    if (newProfile) {
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(newProfile));
    } else {
      localStorage.removeItem(STORAGE_KEYS.PROFILE);
    }
  };

  // Restore auth data from localStorage
  const restoreAuthData = () => {
    const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const storedExpiry = localStorage.getItem(STORAGE_KEYS.TOKEN_EXPIRY);
    const storedProfile = localStorage.getItem(STORAGE_KEYS.PROFILE);

    if (storedToken && storedExpiry) {
      const isExpired = Date.now() > parseInt(storedExpiry);
      if (!isExpired && storedProfile) {
        setToken(storedToken);
        setProfile(JSON.parse(storedProfile));
        return true;
      }
    }
    return false;
  };

  const mapBackendProfileToUserProfile = (
    profileData: any,
    fallbackFirebaseUser?: FirebaseUser | null
  ): UserProfile => {
    return {
      id: profileData?.id || fallbackFirebaseUser?.uid || "",
      firstName:
        profileData?.firstName ||
        fallbackFirebaseUser?.displayName?.split(" ")[0] ||
        "",
      lastName:
        profileData?.surName ||
        profileData?.lastName ||
        fallbackFirebaseUser?.displayName?.split(" ").slice(1).join(" ") ||
        "",
      email: profileData?.email || fallbackFirebaseUser?.email || "",
      role: (profileData?.role || "USER").toString(),
    };
  };

  const fetchAndSetProfile = async (
    firebaseUser: FirebaseUser,
    idToken: string
  ): Promise<UserProfile> => {
    const profileData = await apiService.getUserProfile(firebaseUser.uid, idToken);

    if (!profileData || (profileData as any)?.error) {
      const msg =
        (profileData as any)?.error ||
        "Failed to fetch user profile";
      throw new Error(msg);
    }

    const mappedProfile = mapBackendProfileToUserProfile(profileData, firebaseUser);
    setProfile(mappedProfile);
    persistAuthData(idToken, mappedProfile);

    apiService.setUserContext({
      userId: mappedProfile.id,
      role: mappedProfile.role,
      firstName: mappedProfile.firstName,
      surname: mappedProfile.lastName,
      email: mappedProfile.email,
    });
    console.log(`User data set: ${mappedProfile}`)
    return mappedProfile;
  };

  // Refresh token periodically to keep session alive
  const startTokenRefreshInterval = (firebaseUser: FirebaseUser) => {
    if (tokenRefreshIntervalRef.current) {
      clearInterval(tokenRefreshIntervalRef.current);
    }

    // Refresh every 55 minutes (Firebase tokens last ~1 hour)
    tokenRefreshIntervalRef.current = setInterval(async () => {
      try {
        if (isOnline) {
          const newToken = await firebaseUser.getIdToken(true);
          setToken(newToken);
          persistAuthData(newToken, userProfile);
          console.log('Token refreshed successfully');
        }
      } catch (err) {
        console.error('Failed to refresh token:', err);
      }
    }, 55 * 60 * 1000);
  };

  // Listen for online/offline changes
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log('Back online');
    };
    const handleOffline = () => {
      setIsOnline(false);
      console.log('Offline - using cached session');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    
    // Try to restore from localStorage first
    const restored = restoreAuthData();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        clearInterval(tokenRefreshIntervalRef.current || 0);
        setProfile(null);
        setToken("");
        apiService.setUserContext(null);
        persistAuthData("", null);
        setLoading(false);
        return;
      }

      try {
        const tokenId = await firebaseUser.getIdToken(true);
        setToken(tokenId);
        await fetchAndSetProfile(firebaseUser, tokenId);
        
        // Start periodic token refresh
        startTokenRefreshInterval(firebaseUser);
      } catch (err) {
        console.error("Failed to hydrate user profile:", err);
        
        // If fetch failed but we have cached data, use it (offline scenario)
        if (!restored) {
          setProfile(null);
          setToken("");
          persistAuthData("", null);
        }
      } finally {
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (tokenRefreshIntervalRef.current) {
        clearInterval(tokenRefreshIntervalRef.current);
      }
    };
  }, []);

  const signAdmin = (data: any): Promise<UserProfile | null> => {
    setLoading(true);
    clearError();
    let adminProfile;
    try {
      handleApiCall(
        () => apiService.signInAdmin(data),
        () => (adminProfile = data),
        (error) => setError(error)
      );
      const mappedProfile: UserProfile | null = mapBackendProfileToUserProfile(adminProfile);
      setProfile(mappedProfile);
      persistAuthData(token, mappedProfile);

      if (mappedProfile) {
        apiService.setUserContext({
          userId: mappedProfile.id,
          role: mappedProfile.role,
          firstName: mappedProfile.firstName,
          surname: mappedProfile.lastName,
          email: mappedProfile.email,
        });
      }

      return Promise.resolve(mappedProfile);
    } catch (error) {
      return Promise.resolve(null);
    }
  }

  const signInWithEmail = async (email: string, password: string): Promise<UserProfile | null> => {
    setLoading(true);
    clearError();
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = credential.user;

      const tokenId = await firebaseUser.getIdToken(true);
      setToken(tokenId);

      const profile = await fetchAndSetProfile(firebaseUser, tokenId);
      
      // Start token refresh interval
      startTokenRefreshInterval(firebaseUser);
      
      return profile;
    } catch (err: any) {
      console.error('Firebase signInWithEmailAndPassword error:', err.code, err.message);
      let errorMessage = "Signing in failed. Please try again.";

      switch (err.code) {
        case 'auth/invalid-email':
          errorMessage = 'Invalid email address';
          break;
        case 'auth/user-disabled':
          errorMessage = 'This account has been disabled';
          break;
        case 'auth/user-not-found':
          errorMessage = 'No account found with this email';
          break;
        case 'auth/wrong-password':
          errorMessage = 'Invalid password';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Too many failed attempts. Please try again later';
          break;
        default:
          if (err instanceof Error && err.message) {
            errorMessage = err.message;
          }
          break;
      }

      setError(errorMessage);
      setProfile(null);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const signInWithToken = async (customToken: string) => {
    setLoading(true);
    clearError();
    try {
      const authClient = getAuth(app);
      const { signInWithCustomToken } = await import('firebase/auth');
      
      const credential = await signInWithCustomToken(authClient, customToken);
      const firebaseUser = credential.user;

      const idToken = await firebaseUser.getIdToken(true);
      setToken(idToken);

      await fetchAndSetProfile(firebaseUser, idToken);
      
      // Start token refresh interval
      startTokenRefreshInterval(firebaseUser);
    } catch (err: any) {
      console.error('Failed to sign in with token', err);
      let errorMessage = "Sign in failed. Please try again.";
      
      if (err.code === 'auth/invalid-custom-token') {
        errorMessage = 'Invalid authentication token. Please try registering again.';
      } else if (err.code === 'auth/custom-token-mismatch') {
        errorMessage = 'Authentication token mismatch. Please try again.';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setProfile(null);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const signOutUser = async () => {
    setLoading(true);
    if (tokenRefreshIntervalRef.current) {
      clearInterval(tokenRefreshIntervalRef.current);
    }
    await signOut(auth);
    setProfile(null);
    setToken("");
    apiService.setUserContext(null);
    persistAuthData("", null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider value={{ token, userProfile, error, clearError, loading, signInWithEmail, signInWithToken, signOutUser, signAdmin, isOnline }}>
      {children}
    </AuthContext.Provider>
  );
}
