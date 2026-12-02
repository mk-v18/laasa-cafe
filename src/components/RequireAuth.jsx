import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../context/AuthContext";

function RequireAuth({ children }) {
  const { user, isAdmin, loading } = useAuth();
  const location = useLocation();

  // A signed-in account without the admin claim is not allowed in: sign it out
  useEffect(() => {
    if (!loading && user && !isAdmin) {
      signOut(auth).catch(() => {});
    }
  }, [loading, user, isAdmin]);

  if (loading) {
    return <div className="auth-loading" style={{ minHeight: "100vh", background: "#faf6ec" }} />;
  }

  if (!user || !isAdmin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default RequireAuth;