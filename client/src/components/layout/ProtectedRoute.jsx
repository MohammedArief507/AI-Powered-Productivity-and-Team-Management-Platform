import { useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { PageLoader } from '../common/Spinner.jsx';

// Only logged-in users can see the pages inside this route
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const wasLoggedIn = useRef(false);

  if (loading) return <PageLoader />;

  if (user) {
    wasLoggedIn.current = true;
    return <Outlet />;
  }

  // A visitor who opened a private page is brought back to it after logging in.
  // Someone who has just LOGGED OUT is not, because the next person to log in may be a different user.
  return <Navigate to="/login" state={wasLoggedIn.current ? undefined : { from: location }} replace />;
}
