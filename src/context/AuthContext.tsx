import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signOut,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth } from '../firebase/config';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  loginAdmin: (email: string, pass: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  isMockAdmin: boolean;
  setMockAdmin: (val: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMockAdmin, setMockAdminState] = useState(() => {
    return localStorage.getItem('hello_beautiful_mock_admin') === 'true';
  });

  const setMockAdmin = (val: boolean) => {
    setMockAdminState(val);
    if (val) {
      localStorage.setItem('hello_beautiful_mock_admin', 'true');
    } else {
      localStorage.removeItem('hello_beautiful_mock_admin');
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (usr) => {
      setUser(usr);
      setLoading(false);
    }, (err) => {
      console.error("AuthStateChanged error:", err);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const isAdmin = (user !== null && user.email === 'tanvir.khc@gmail.com') || isMockAdmin;

  const loginAdmin = async (email: string, pass: string): Promise<boolean> => {
    // strict check
    if (email !== 'tanvir.khc@gmail.com' || pass !== 'ChandanK@111') {
      throw new Error("Invalid admin credentials.");
    }

    try {
      // 1. Try Firebase Authentication first
      const credential = await signInWithEmailAndPassword(auth, email, pass);
      if (credential.user) {
        setMockAdmin(false);
        return true;
      }
    } catch (fbError: any) {
      console.warn("Firebase Auth failed (could be due to unconfigured email provider):", fbError.message);
      
      // 2. Fallback: Authenticate as Mock Admin in client side so developer can check layout instantly
      if (email === 'tanvir.khc@gmail.com' && pass === 'ChandanK@111') {
        setMockAdmin(true);
        return true;
      }
    }
    return false;
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("SignOut failed:", err);
    }
    setMockAdmin(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAdmin,
      loading,
      loginAdmin,
      logout,
      loginWithGoogle,
      isMockAdmin,
      setMockAdmin
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
