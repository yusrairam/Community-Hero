import { initializeApp, getApps } from "firebase/app";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "firebase/auth";

// Check if Firebase environment variables are provided
const env = (import.meta as any).env || {};
const apiKey = env.VITE_FIREBASE_API_KEY;
const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN;
const projectId = env.VITE_FIREBASE_PROJECT_ID;

export const isFirebaseConfigured = !!(apiKey && authDomain && projectId);

export const isSandboxMode = (): boolean => {
  return localStorage.getItem("community_hero_sandbox_mode") === "true";
};

export const shouldUseRealFirebase = (): boolean => {
  return isFirebaseConfigured && !!auth && !isSandboxMode();
};

let app;

let auth: any = null;

if (isFirebaseConfigured) {
  const firebaseConfig = {
    apiKey,
    authDomain,
    projectId,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID
  };
  
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
  } catch (err) {
    console.error("Firebase initialization failed:", err);
  }
}

// User Interface
export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}

// Simulated local accounts
const GET_SIMULATED_USERS = (): Record<string, { passwordHash: string; user: AppUser }> => {
  const data = localStorage.getItem("community_hero_simulated_users");
  return data ? JSON.parse(data) : {};
};

const SAVE_SIMULATED_USERS = (users: Record<string, { passwordHash: string; user: AppUser }>) => {
  localStorage.setItem("community_hero_simulated_users", JSON.stringify(users));
};

let currentSimulatedUser: AppUser | null = (() => {
  const saved = localStorage.getItem("community_hero_current_user");
  return saved ? JSON.parse(saved) : null;
})();

const simulatedListeners: ((user: AppUser | null) => void)[] = [];

const triggerSimulatedListeners = () => {
  simulatedListeners.forEach(listener => listener(currentSimulatedUser));
};

// Exported Auth Service matching specifications
export const authService = {
  get isRealFirebase() {
    return shouldUseRealFirebase();
  },

  isSandboxMode: (): boolean => {
    return isSandboxMode();
  },

  enableSandboxMode: () => {
    localStorage.setItem("community_hero_sandbox_mode", "true");
    // Ensure a default demo user is created
    const users = GET_SIMULATED_USERS();
    const demoEmail = "hero@aligarh.org";
    if (!users[demoEmail]) {
      const demoUser: AppUser = {
        uid: "sim-demo-hero",
        email: demoEmail,
        displayName: "Aligarh Civic Hero",
        photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
      };
      users[demoEmail] = {
        passwordHash: "password123",
        user: demoUser
      };
      SAVE_SIMULATED_USERS(users);
    }
    
    // Auto sign-in
    currentSimulatedUser = users[demoEmail].user;
    localStorage.setItem("community_hero_current_user", JSON.stringify(currentSimulatedUser));
    triggerSimulatedListeners();
  },

  disableSandboxMode: () => {
    localStorage.removeItem("community_hero_sandbox_mode");
    currentSimulatedUser = null;
    localStorage.removeItem("community_hero_current_user");
    triggerSimulatedListeners();
  },

  getCurrentUser: (): AppUser | null => {
    if (shouldUseRealFirebase()) {
      const fbUser = auth.currentUser;
      if (fbUser) {
        return {
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName: fbUser.displayName || "Community Hero",
          photoURL: fbUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${fbUser.uid}`
        };
      }
    }
    return currentSimulatedUser;
  },

  signUpWithEmail: async (email: string, password: string, fullName: string): Promise<AppUser> => {
    if (shouldUseRealFirebase()) {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      if (credential.user) {
        await updateProfile(credential.user, {
          displayName: fullName,
          photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${credential.user.uid}`
        });
        return {
          uid: credential.user.uid,
          email: credential.user.email || "",
          displayName: fullName,
          photoURL: credential.user.photoURL || ""
        };
      }
      throw new Error("Failed to create user profile");
    } else {
      const users = GET_SIMULATED_USERS();
      if (users[email.toLowerCase()]) {
        throw new Error("auth/email-already-in-use: An account with this email already exists.");
      }
      
      const uid = "sim-" + Math.random().toString(36).substring(2, 11);
      const newUser: AppUser = {
        uid,
        email,
        displayName: fullName,
        photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`
      };
      
      users[email.toLowerCase()] = {
        passwordHash: password,
        user: newUser
      };
      
      SAVE_SIMULATED_USERS(users);
      currentSimulatedUser = newUser;
      localStorage.setItem("community_hero_current_user", JSON.stringify(newUser));
      triggerSimulatedListeners();
      return newUser;
    }
  },

  signInWithEmail: async (email: string, password: string): Promise<AppUser> => {
    if (shouldUseRealFirebase()) {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      return {
        uid: credential.user.uid,
        email: credential.user.email || "",
        displayName: credential.user.displayName || "Community Hero",
        photoURL: credential.user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${credential.user.uid}`
      };
    } else {
      const users = GET_SIMULATED_USERS();
      const account = users[email.toLowerCase()];
      if (!account || account.passwordHash !== password) {
        throw new Error("auth/invalid-credential: The email or password entered is incorrect.");
      }
      
      currentSimulatedUser = account.user;
      localStorage.setItem("community_hero_current_user", JSON.stringify(account.user));
      triggerSimulatedListeners();
      return account.user;
    }
  },

  signInWithGoogle: async (): Promise<AppUser> => {
    if (shouldUseRealFirebase()) {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      return {
        uid: credential.user.uid,
        email: credential.user.email || "",
        displayName: credential.user.displayName || "Community Member",
        photoURL: credential.user.photoURL || ""
      };
    } else {
      const uid = "google-sim-" + Math.random().toString(36).substring(2, 11);
      const googleUser: AppUser = {
        uid,
        email: "google.member@example.com",
        displayName: "Aligarh Civic Hero",
        photoURL: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
      };
      
      currentSimulatedUser = googleUser;
      localStorage.setItem("community_hero_current_user", JSON.stringify(googleUser));
      triggerSimulatedListeners();
      return googleUser;
    }
  },

  resetPassword: async (email: string): Promise<void> => {
    if (shouldUseRealFirebase()) {
      await sendPasswordResetEmail(auth, email);
    } else {
      const users = GET_SIMULATED_USERS();
      if (!users[email.toLowerCase()]) {
        throw new Error("auth/user-not-found: No account found with this email.");
      }
      return;
    }
  },

  logout: async (): Promise<void> => {
    if (shouldUseRealFirebase()) {
      await signOut(auth);
    } else {
      currentSimulatedUser = null;
      localStorage.removeItem("community_hero_current_user");
      triggerSimulatedListeners();
    }
  },

  onAuthStatusChanged: (callback: (user: AppUser | null) => void) => {
    if (shouldUseRealFirebase()) {
      return onAuthStateChanged(auth, (fbUser) => {
        if (fbUser) {
          callback({
            uid: fbUser.uid,
            email: fbUser.email || "",
            displayName: fbUser.displayName || "Community Hero",
            photoURL: fbUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${fbUser.uid}`
          });
        } else {
          callback(null);
        }
      });
    } else {
      simulatedListeners.push(callback);
      callback(currentSimulatedUser);
      return () => {
        const index = simulatedListeners.indexOf(callback);
        if (index > -1) {
          simulatedListeners.splice(index, 1);
        }
      };
    }
  }
};
