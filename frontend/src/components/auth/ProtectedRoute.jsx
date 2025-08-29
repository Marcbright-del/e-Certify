// src/components/auth/ProtectedRoute.jsx

import { Navigate } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
  // Check for the access token in local storage
  const token = localStorage.getItem('accessToken');

  // If there's no token, redirect the user to the login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If there is a token, render the child components (the protected page)
  return children;
};

export default ProtectedRoute;