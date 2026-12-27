import { Navigate } from "react-router-dom";

function RoleProtectedRoute({ children, allowedRole, allowedRoles }) {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");

  if (!token || !userData) {
    return <Navigate to="/" replace />;
  }

  let user;

  try {
    user = JSON.parse(userData);
  } catch {
    localStorage.clear();
    return <Navigate to="/" replace />;
  }

  const permittedRoles = Array.isArray(allowedRoles)
    ? allowedRoles
    : allowedRole
    ? [allowedRole]
    : [];

  if (permittedRoles.length > 0 && !permittedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default RoleProtectedRoute;
