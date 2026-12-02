import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function PublicOnlyRoute({ children }) {
  const { user, isAdmin, loading } = useAuth();

  if (loading) {
    return <div className="auth-loading" style={{ minHeight: "100vh", background: "#faf6ec" }} />;
  }

  if (user && isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default PublicOnlyRoute;