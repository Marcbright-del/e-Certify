// src/pages/PricingPage.jsx

import { loadStripe } from '@stripe/stripe-js';
import axios from 'axios';
import { CheckCircle } from 'lucide-react';
import apiClient from '../api/apiClient'
import { motion } from 'framer-motion';

// --- Initialize Stripe ---
// Load Stripe with your publishable key outside of the component to avoid re-creating it on every render.
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const PricingPage = () => {
    // --- Handler to initiate the checkout process ---
     const handleCheckout = async () => {
        try {
            // 1. Get the token from local storage
            const token = localStorage.getItem('accessToken');
            if (!token) {
                // You could redirect to login here: navigate('/login');
                alert("You must be logged in to subscribe.");
                return;
            }

            // 2. Make the request from our backend to create the session
            const response = await apiClient.post(
                '/api/billing/create-checkout-session/', 
                {}, // The body is empty, which is fine
                {
                    // 3. Explicitly add the Authorization header for this request
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            const sessionId = response.data.id;

            // 4. Redirect to Stripe Checkout
            const stripe = await stripePromise;
            const { error } = await stripe.redirectToCheckout({
                sessionId: sessionId,
            });

            if (error) {
                console.error("Stripe checkout error:", error);
            }
        } catch (error) {
            console.error("Failed to create checkout session:", error);
            // Check for a 401 error specifically
            if (error.response && error.response.status === 401) {
                alert("Your session has expired. Please log in again.");
                // Here you would navigate('/login');
            } else {
                alert("Could not initiate payment. Please try again.");
            }
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-[#1a202c] to-blue-900 p-4 text-white">
            <motion.div 
                initial={{ opacity: 0, y: -20 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ duration: 0.5 }}
                className="text-center mb-12"
            >
                <h1 className="text-5xl font-bold">Choose Your Plan</h1>
                <p className="mt-4 text-lg text-gray-400">Unlock advanced features and certify unlimited documents.</p>
            </motion.div>

            <div className="flex flex-wrap justify-center gap-8">
                {/* Free Tier Card */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="w-full max-w-sm p-8 bg-gray-800/60 backdrop-blur-lg border border-gray-700 rounded-lg"
                >
                    <h2 className="text-2xl font-semibold">Free Tier</h2>
                    <p className="mt-4 text-gray-400">For casual users and testing.</p>
                    <p className="mt-6 text-4xl font-bold">
                        $0 <span className="text-lg font-normal text-gray-400">/ month</span>
                    </p>
                    <ul className="mt-6 space-y-4">
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> 5 Document Uploads / mo</li>
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> Digital Signatures</li>
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> Public Verification</li>
                    </ul>
                    <button className="w-full mt-8 py-3 bg-gray-600 rounded-lg cursor-not-allowed">
                        Your Current Plan
                    </button>
                </motion.div>

                {/* Pro Tier Card */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className="w-full max-w-sm p-8 bg-gray-800/60 backdrop-blur-lg border-2 border-blue-500 rounded-lg shadow-blue-500/20 shadow-lg"
                >
                    <h2 className="text-2xl font-semibold">Pro Tier</h2>
                    <p className="mt-4 text-gray-400">For professionals and businesses.</p>
                    <p className="mt-6 text-4xl font-bold">
                        $10 <span className="text-lg font-normal text-gray-400">/ month</span>
                    </p>
                    <ul className="mt-6 space-y-4">
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> Unlimited Document Uploads</li>
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> Branded Certificates (Soon)</li>
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> API Access (Soon)</li>
                        <li className="flex items-center"><CheckCircle className="h-5 w-5 mr-3 text-green-400" /> Priority Support</li>
                    </ul>
                    <button 
                        onClick={handleCheckout} 
                        className="w-full mt-8 py-3 font-bold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 transition-all duration-300 rounded-lg"
                    >
                        Upgrade to Pro
                    </button>
                </motion.div>
            </div>
        </div>
    );
};

export default PricingPage;