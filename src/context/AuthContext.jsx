import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

const AuthContext = createContext({ user: null, isAdmin: false, loading: true });

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, isAdmin: false, loading: true });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setState({ user: null, isAdmin: false, loading: false });
        return;
      }

      // Only accounts with the admin claim may use the app. (The backend
      // enforces this too; checking here keeps non-admins out of the UI.)
      try {
        const tokenResult = await firebaseUser.getIdTokenResult();
        setState({
          user: firebaseUser,
          isAdmin: tokenResult.claims.admin === true,
          loading: false,
        });
      } catch {
        setState({ user: null, isAdmin: false, loading: false });
      }
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={state}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}