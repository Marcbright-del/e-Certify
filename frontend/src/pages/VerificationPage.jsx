import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import apiClient from '../api/apiClient';

// ICONS
import { ShieldCheck, Upload, FileCheck, XCircle, Clock, Loader2 } from 'lucide-react';

const VerificationPage = () => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [verificationResult, setVerificationResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    
    // This hook allows us to read URL query parameters like ?hash=...
    const [searchParams] = useSearchParams();

    // This effect runs once when the page loads to check for a hash in the URL.
    useEffect(() => {
        const hashFromUrl = searchParams.get('hash');
        
        // If a hash is found in the URL, automatically start the verification.
        if (hashFromUrl) {
            setIsLoading(true);
            const verifyByHash = async () => {
                try {
                    const response = await apiClient.get(`/api/documents/verify_by_hash/${hashFromUrl}/`);
                    setVerificationResult(response.data);
                } catch (err) {
                    if (err.response) {
                        setVerificationResult(err.response.data);
                    } else {
                        setError("A network error occurred.");
                    }
                } finally {
                    setIsLoading(false);
                }
            };
            verifyByHash();
        }
    }, [searchParams]); // It re-runs if the URL parameters ever change.

    // Handler for when a user selects a file from their computer.
    const handleFileChange = (event) => {
        setSelectedFile(event.target.files[0]);
        setVerificationResult(null); // Reset previous results
        setError('');
    };

    // Handler for when a user clicks the "Verify Document" button for a manual upload.
    const handleVerification = async () => {
        if (!selectedFile) {
            setError('Please select a file to verify.');
            return;
        }
        setIsLoading(true);
        setVerificationResult(null);
        setError('');

        const formData = new FormData();
        formData.append('document', selectedFile);

        try {
            const response = await apiClient.post('/api/documents/verify/', formData);
            setVerificationResult(response.data);
        } catch (err) {
            if (err.response) {
                setVerificationResult(err.response.data);
            } else {
                setError('A network error occurred. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    // A helper component to render the result card based on verification status.
    const ResultCard = ({ result }) => {
        if (!result) return null;

        const baseClasses = "mt-6 p-6 rounded-lg border text-center";
        const statusMap = {
            verified: {
                icon: <FileCheck className="h-16 w-16 mx-auto text-green-400" />,
                classes: "bg-green-900/50 border-green-700",
                title: "Document Verified",
            },
            forged: {
                icon: <XCircle className="h-16 w-16 mx-auto text-red-400" />,
                classes: "bg-red-900/50 border-red-700",
                title: "Verification Failed",
            },
            pending: {
                icon: <Clock className="h-16 w-16 mx-auto text-yellow-400" />,
                classes: "bg-yellow-900/50 border-yellow-700",
                title: "Verification Pending",
            }
        };
        const statusInfo = statusMap[result.status] || statusMap.forged;

        return (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`${baseClasses} ${statusInfo.classes}`}>
                {statusInfo.icon}
                <h3 className="mt-4 text-2xl font-bold">{statusInfo.title}</h3>
                <p className="mt-2 text-gray-300">{result.message}</p>
                {result.issuer && <p className="mt-4 text-sm"><strong>Issuer:</strong> {result.issuer}</p>}
                {result.certified_at && <p className="text-sm"><strong>Certified On:</strong> {new Date(result.certified_at).toLocaleString()}</p>}
            </motion.div>
        );
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-[#1a202c] to-blue-900 p-4">
            <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-lg">
                <div className="bg-gray-800/60 backdrop-blur-lg border-gray-700/50 rounded-lg p-8">
                    <div className="text-center mb-6">
                        <ShieldCheck className="h-12 w-12 mx-auto text-blue-400" />
                        <h1 className="mt-2 text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                            Public Document Verification
                        </h1>
                        <p className="mt-2 text-gray-400"> To verify a document, upload the ORIGINAL file. To use a certificate, please scan the QR code.</p>
                    </div>
                    {/* Hide the uploader if verification happened automatically via URL */}
                    {!searchParams.get('hash') && (
                         <div className="space-y-4">
                            <input id="file-verify" type="file" onChange={handleFileChange} className="block w-full text-sm text-gray-400 file:mr-4 file:py-3 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600"/>
                            <button onClick={handleVerification} disabled={isLoading || !selectedFile} className="w-full flex items-center justify-center text-base py-3 font-bold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 transition-all duration-300 disabled:opacity-50 rounded-md">
                                {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : 'Verify Document'}
                            </button>
                            {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        </div>
                    )}
                    {/* Show a spinner while auto-verifying from URL */}
                    {isLoading && searchParams.get('hash') && <div className="flex justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}

                    <ResultCard result={verificationResult} />
                </div>
                <div className="text-center mt-6">
                    <Link to="/login" className="text-sm text-blue-400 hover:underline">
                        Issuer or Member? Login here
                    </Link>
                </div>
            </motion.div>
        </div>
    );
};

export default VerificationPage;