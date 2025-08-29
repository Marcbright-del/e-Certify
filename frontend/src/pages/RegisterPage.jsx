import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, User, Mail, Lock, AlertCircle } from 'lucide-react';
import axios from 'axios';
import apiClient from '../api/apiClient';

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const RegisterPage = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Enhanced validation logic
  const validateForm = () => {
    const newErrors = {};

    if (!username) {
      newErrors.username = ['Username is required.'];
    }
    if (!email) {
      newErrors.email = ['Email is required.'];
    }
    if (!password) {
      newErrors.password = ['Password is required.'];
    } else if (password.length < 8) {
      newErrors.password = ['Password must be at least 8 characters long.'];
    }
    if (!password2) {
      newErrors.password2 = ['Please confirm your password.'];
    } else if (password && password !== password2) {
      newErrors.password2 = ["Passwords do not match."];
    }
    
    setErrors(newErrors);
    // Return true if there are no errors
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    
    // Perform client-side validation first
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setErrors({});
    const registrationData = { username, email, password, password2 };

    try {
      const response = await apiClient.post('/api/users/register/', registrationData);
      console.log('Registration successful:', response.data);
      alert('Registration successful! You can now log in.');
    } catch (error) {
      if (error.response && error.response.data) {
        console.error('Registration failed with validation errors:', error.response.data);
        setErrors(error.response.data);
      } else {
        console.error('An unexpected error occurred:', error);
        setErrors({ general: 'An unexpected error occurred. Please try again.' });
      }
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
            <CardTitle className="text-2xl font-bold text-white">Create an Account</CardTitle>
            <CardDescription className="text-gray-400">
              Join us to secure your digital documents.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <div className="grid w-full items-center gap-5">
                
                {errors.general && (
                  <div className="flex items-center p-3 text-sm text-red-400 bg-red-900/40 rounded-md">
                      <AlertCircle className="w-5 h-5 mr-3" />
                      {errors.general}
                  </div>
                )}

                {/* --- USERNAME FIELD WITH ENHANCED ERROR DISPLAY --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="username" className="text-gray-300 mb-1">Username</Label>
                  <div className="relative flex items-center">
                    <User className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input
                      id="username"
                      placeholder="e.g., john.doe"
                      className={`pl-10 bg-gray-700/50 border-gray-600 text-white focus:ring-blue-500 w-full ${errors.username ? 'border-red-500' : ''}`}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                  {errors.username && <p className="text-red-500 text-xs mt-1 px-1">{errors.username[0]}</p>}
                </div>

                {/* --- EMAIL FIELD WITH ENHANCED ERROR DISPLAY --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="email" className="text-gray-300 mb-1">Email</Label>
                  <div className="relative flex items-center">
                    <Mail className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      className={`pl-10 bg-gray-700/50 border-gray-600 text-white w-full ${errors.email ? 'border-red-500' : ''}`}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {errors.email && <p className="text-red-500 text-xs mt-1 px-1">{errors.email[0]}</p>}
                </div>

                {/* --- PASSWORD FIELD WITH ENHANCED ERROR DISPLAY --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="password" className="text-gray-300 mb-1">Password</Label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter a strong password"
                      className={`pl-10 bg-gray-700/50 border-gray-600 text-white w-full ${errors.password ? 'border-red-500' : ''}`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  {errors.password && <p className="text-red-500 text-xs mt-1 px-1">{errors.password[0]}</p>}
                </div>

                {/* --- CONFIRM PASSWORD FIELD WITH ENHANCED ERROR DISPLAY --- */}
                <div className="flex flex-col space-y-1.5">
                  <Label htmlFor="password2" className="text-gray-300 mb-1">Confirm Password</Label>
                  <div className="relative flex items-center">
                    <Lock className="absolute left-3 h-5 w-5 text-gray-400" />
                    <Input
                      id="password2"
                      type="password"
                      placeholder="Re-enter your password"
                      className={`pl-10 bg-gray-700/50 border-gray-600 text-white w-full ${errors.password2 ? 'border-red-500' : ''}`}
                      value={password2}
                      onChange={(e) => setPassword2(e.target.value)}
                    />
                  </div>
                   {errors.password2 && <p className="text-red-500 text-xs mt-1 px-1">{errors.password2[0]}</p>}
                </div>

                <Button
                  disabled={loading}
                  className="w-full mt-4 font-bold text-white text-base py-6 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 transition-all duration-300 disabled:opacity-50"
                >
                  {loading ? 'Registering...' : 'Register'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default RegisterPage;