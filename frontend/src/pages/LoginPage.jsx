// src/pages/LoginPage.jsx

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, Lock, AlertCircle } from 'lucide-react';
import axios from 'axios';
import apiClient from '../api/apiClient';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const LoginPage = () => {
  // State for username (or email), password, errors, and loading
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate(); // Hook to programmatically navigate

  // Handle form submission
  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Send login request to the backend
      const response = await axios.post('http://127.0.0.1:8000/api/token/', {
        username: username,
        password: password,
      });


      // If login is successful, backend sends back access and refresh tokens
      const { access, refresh } = response.data;

      // --- CRITICAL: Store tokens securely ---
      // localStorage is simple for this tutorial, but for production, consider HttpOnly cookies
      localStorage.setItem('accessToken', access);
      localStorage.setItem('refreshToken', refresh);

      // Set the default Authorization header for all future axios requests
     

      // Redirect user to their dashboard (we'll create this page later)
      navigate('/dashboard'); 

    } catch (err) {
      // Handle login errors (e.g., wrong credentials)
      console.error("Login failed:", err);
      setError('Invalid username or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-[#1a202c] to-blue-900 p-4">
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-[380px] bg-gray-800/60 backdrop-blur-lg border-gray-700/50">
          <CardHeader className="text-center">
            <div className="flex justify-center items-center mb-4">
              <ShieldCheck className="h-10 w-10 text-blue-400" />
              <h1 className="ml-2 text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                e-Certify
              </h1>
            </div>
            <CardTitle className="text-2xl font-bold text-white">Welcome Back</CardTitle>
            <CardDescription className="text-gray-400">
              Sign in to access your account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="grid w-full items-center gap-5">

                {/* --- Display Login Error --- */}
                {error && (
                  <div className="flex items-center p-3 text-sm text-red-400 bg-red-900/40 rounded-md">
                      <AlertCircle className="w-5 h-5 mr-3" />
                      {error}
                  </div>
                )}

                {/* --- Username/Email Field --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="username" className="text-gray-300 mb-1">Username or Email</Label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input 
                      id="username" 
                      placeholder="e.g., john.doe" 
                      className="pl-10 bg-gray-700/50 border-gray-600 text-white focus:ring-blue-500 w-full"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                {/* --- Password Field --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="password" className="text-gray-300 mb-1">Password</Label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input 
                      id="password" 
                      type="password" 
                      placeholder="Enter your password"
                      className="pl-10 bg-gray-700/50 border-gray-600 text-white w-full"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                <Button 
                  disabled={loading} 
                  className="w-full mt-4 font-bold text-white text-base py-6 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 transition-all duration-300 disabled:opacity-50"
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </Button>
              </div>
            </form>
          </CardContent>
          {/* --- Footer Link to Register Page --- */}
          <CardFooter className="flex justify-center text-sm">
            <p className="text-gray-400">
              Don't have an account?{' '}
              <Link to="/register" className="font-medium text-blue-400 hover:underline">
                Sign Up
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
};

export default LoginPage;