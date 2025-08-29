import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import apiClient from '../api/apiClient';

// LUCIDE REACT ICONS
import { 
    LogOut, Upload, FileCheck, AlertTriangle, Loader2, KeyRound, 
    Download, ShieldQuestion, ShieldCheck, ShieldAlert, Search, Edit 
} from 'lucide-react';

// SHADCN UI COMPONENTS
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";



const DashboardPage = () => {
    // --- STATE MANAGEMENT ---
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [documents, setDocuments] = useState([]);
    const navigate = useNavigate();

    // Upload related states
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadTitle, setUploadTitle] = useState('');
    const [uploadStatus, setUploadStatus] = useState({ type: '', message: '' });
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef(null);

    // Document management states
    const [searchTerm, setSearchTerm] = useState('');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingDoc, setEditingDoc] = useState(null);
    const [newTitle, setNewTitle] = useState('');

    // Signing related states
    const [isSignModalOpen, setIsSignModalOpen] = useState(false);
    const [signingDoc, setSigningDoc] = useState(null);
    const [password, setPassword] = useState('');
    const [signError, setSignError] = useState('');
    const [isSigning, setIsSigning] = useState(false);

    // Certificate download state
    const [downloadingId, setDownloadingId] = useState(null);
    
    // Analysis modal states
    const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
    const [selectedAnalysis, setSelectedAnalysis] = useState(null);

    const [searchParams, setSearchParams] = useSearchParams();
    // --- SIDE EFFECTS ---

    // Effect 1: Fetch user profile on component mount
    // Effect 1: Fetch user profile ONCE on component mount.
    useEffect(() => {
        const fetchUserProfile = async () => {
            try {
                // The apiClient interceptor handles the token automatically!
                const response = await apiClient.get('/api/users/profile/');
                setUser(response.data);
            } catch (error) {
                console.error("Failed to fetch user profile, logging out.", error);
                handleLogout(); 
            }
        };
        fetchUserProfile();
    }, []);

    // Effect 2: Fetch documents when user or search term changes.
    useEffect(() => {
        if (!user) return;
        const fetchDocuments = async () => {
            setLoading(true);
            try {
                // The apiClient interceptor handles the token automatically!
                const response = await apiClient.get(`/api/documents/?search=${searchTerm}`);
                setDocuments(response.data);
            } catch (error) {
                toast.error("Failed to fetch documents.");
            } finally {
                setLoading(false);
            }
        };
        const searchTimer = setTimeout(() => fetchDocuments(), 300);
        return () => clearTimeout(searchTimer);
    }, [user, searchTerm]);

    useEffect(() => {
        const paymentStatus = searchParams.get('payment');
        const sessionId = searchParams.get('session_id');

        if (paymentStatus === 'success' && sessionId) {
            toast.loading("Finalizing your subscription, please wait...", {
                id: 'payment-toast',
                duration: 30000 // Long duration, we'll dismiss it manually
            });

            const pollSubscriptionStatus = setInterval(async () => {
                try {
                    const response = await apiClient.get('/api/billing/check-subscription-status/');
                    if (response.data.status === 'complete') {
                        // SUCCESS!
                        clearInterval(pollSubscriptionStatus);
                        toast.success("Upgrade Successful!", {
                            id: 'payment-toast',
                            description: "Welcome to the Pro Plan. Your account is updated.",
                        });
                        // Re-fetch user data to update the UI
                        const profileResponse = await apiClient.get('/api/users/profile/');
                        setUser(profileResponse.data);
                        setSearchParams({}); // Clean the URL
                    }
                    // If status is 'pending', the interval will just run again
                } catch (error) {
                    // If something goes wrong, stop polling and show an error
                    clearInterval(pollSubscriptionStatus);
                    toast.error("An error occurred while confirming your subscription.", { id: 'payment-toast' });
                    setSearchParams({});
                }
            }, 2000); // Poll every 2 seconds

            // Cleanup: Stop polling if the user navigates away
            return () => clearInterval(pollSubscriptionStatus);
        } else if (paymentStatus === 'cancelled') {
            toast.info("Payment Cancelled");
            setSearchParams({});
        }
    }, [searchParams, setSearchParams]);
    // --- ACTION HANDLERS ---

    const handleLogout = () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        navigate('/login');
    };

    const handleFileChange = (event) => {
        setSelectedFile(event.target.files[0]);
        setUploadStatus({ type: '', message: '' });
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setUploadStatus({ type: 'error', message: 'Please select a file first.' });
            return;
        }
        setIsUploading(true);
        setUploadStatus({ type: 'info', message: 'Uploading and processing...' });

        const formData = new FormData();
        formData.append('document', selectedFile);
        formData.append('title', uploadTitle || selectedFile.name);

        try {
            // No more manual headers needed!
            const response = await apiClient.post('/api/documents/upload/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadStatus({ type: 'success', message: `File uploaded! Analysis is running...` });
            
            setDocuments(prevDocs => [response.data, ...prevDocs]);
            toast.success("File uploaded! Analysis running in background.");
            
            // Reset form
            setSelectedFile(null);
            setUploadTitle('');
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        } catch (error) {
            const errorMessage = error.response?.data?.error || 'Upload failed.';
            setUploadStatus({ type: 'error', message: errorMessage });
            toast.error(error.response?.data?.error || 'Upload failed.');
        } finally {
            setIsUploading(false);
        }
    };

    const openSignModal = (doc) => {
        setSigningDoc(doc);
        setIsSignModalOpen(true);
        setPassword('');
        setSignError('');
    };

    const handleSignDocument = async () => {
        if (!password) {
            setSignError("Password is required.");
            return;
        }
        setIsSigning(true);
        
        try {
            const response = await apiClient.post(`/api/documents/${signingDoc.id}/sign/`, { password });
            setDocuments(documents.map(doc => doc.id === signingDoc.id ? response.data : doc));
            setIsSignModalOpen(false);
            toast.success("Document certified successfully!");
        } catch (error) {
            setSignError(error.response?.data?.error || "An error occurred.");
        } finally {
            setIsSigning(false);
        }
    };

    const handleDownloadCertificate = async (docId) => {
        setDownloadingId(docId);
        try {
            const response = await apiClient.get(`/api/documents/${docId}/certificate/`, { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `e-certify-certificate-${docId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            toast.error("Could not download certificate.");
        } finally {
            setDownloadingId(null);
        }
    };

    const openEditModal = (doc) => {
        setEditingDoc(doc);
        setNewTitle(doc.title || '');
        setIsEditModalOpen(true);
    };

    const handleUpdateTitle = async () => {
        if (!editingDoc) return;
        try {
            const response = await apiClient.patch(`/api/documents/${editingDoc.id}/`, { title: newTitle });
            setDocuments(documents.map(doc => doc.id === editingDoc.id ? response.data : doc));
            toast.success("Document title updated!");
            setIsEditModalOpen(false);
        } catch (error) {
            toast.error("Failed to update title.");
        }
    };

    // --- HELPER COMPONENTS ---

    const AnalysisStatusBadge = ({ analysis }) => {
        if (!analysis) {
            return (
                <div 
                    className="flex items-center text-xs font-bold text-gray-400 cursor-pointer"
                    onClick={() => {
                        setSelectedAnalysis({ score: -2, flags: ["Analysis is currently in progress. Please check back in a moment."] });
                        setIsAnalysisModalOpen(true);
                    }}
                >
                    <ShieldQuestion className="h-4 w-4 mr-1" />
                    ANALYZING...
                </div>
            );
        }

        const score = analysis.score;
        let colorClass = 'text-green-400';
        let text = 'LOW RISK';
        let Icon = ShieldCheck;

        if (score > 60) {
            colorClass = 'text-red-500';
            text = 'HIGH RISK';
            Icon = ShieldAlert;
        } else if (score > 30) {
            colorClass = 'text-yellow-400';
            text = 'MEDIUM RISK';
            Icon = ShieldAlert;
        }

        return (
            <div 
                className={`flex items-center text-xs font-bold cursor-pointer ${colorClass}`}
                onClick={() => {
                    setSelectedAnalysis(analysis);
                    setIsAnalysisModalOpen(true);
                }}
            >
                <Icon className="h-4 w-4 mr-1" />
                {text}
            </div>
        );
    };

    // --- RENDER LOGIC ---

    if (loading && !user) {
        return <div className="min-h-screen bg-gray-900 flex justify-center items-center text-white"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white">
            <header className="bg-gray-800 p-4 shadow-md flex justify-between items-center">
                <h1 className="text-xl font-bold">e-Certify Dashboard</h1>
                <div className="flex items-center gap-4">
                    <Link to="/activity" className="px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 rounded-md">Activity Log</Link>
                    <Link to="/team" className="px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 rounded-md">Manage Team</Link>
                    <Link to="/pricing" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors text-sm font-medium">Upgrade Plan</Link>
                    <button onClick={handleLogout} className="flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 rounded-md transition-colors">
                        <LogOut className="h-5 w-5 mr-2" />
                        Logout
                    </button>
                </div>
            </header>

            {user ? (
                <main className="p-8">
                    <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300 mb-8">
                        Welcome back, {user.username}!
                    </h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        {/* Profile Card */}
                        <div className="p-6 bg-gray-800/50 rounded-lg border border-gray-700">
                            <h3 className="text-xl font-semibold mb-4">Your Profile Information</h3>
                            <p className="mt-2 text-gray-300"><strong>Email:</strong> {user.email}</p>
                            <p className="mt-1 text-gray-300"><strong>User Role:</strong> {user.role}</p>
                            <p className="mt-1 text-gray-300"><strong>Subscription Plan:</strong> {user.subscription}</p>
                        </div>

                        {/* Document Upload Card */}
                        <div className="p-6 bg-gray-800/50 rounded-lg border border-gray-700">
                            <h3 className="text-xl font-semibold mb-4">Certify a New Document</h3>
                            <div className="flex flex-col space-y-4">
                                <div>
                                    <Label htmlFor="doc-title" className="text-sm font-medium text-gray-300">Document Title (Optional)</Label>
                                    <Input id="doc-title" type="text" placeholder="e.g., Employment Contract" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} className="bg-gray-700 border-gray-600 mt-1" />
                                </div>
                                <div>
                                    <Label className="text-sm font-medium text-gray-300">Select Document</Label>
                                    <div className="flex items-center gap-4 mt-1">
                                        <Button type="button" onClick={() => fileInputRef.current?.click()}>Choose File</Button>
                                        <p className="text-sm text-gray-400 truncate">{selectedFile ? selectedFile.name : 'No file chosen'}</p>
                                    </div>
                                    <Input id="file-upload" type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                                </div>
                                <button onClick={handleUpload} disabled={!selectedFile || isUploading} className="flex items-center justify-center w-full px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                    <Upload className="h-5 w-5 mr-2" />
                                    {isUploading ? 'Processing...' : 'Upload and Process'}
                                </button>
                                {uploadStatus.message && (
                                    <div className={`flex items-center p-3 text-sm rounded-md ${uploadStatus.type === 'success' ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                                        {uploadStatus.type === 'success' ? <FileCheck className="h-5 w-5 mr-2" /> : <AlertTriangle className="h-5 w-5 mr-2" />}
                                        {uploadStatus.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Document List Section */}
                    <div className="mt-10 bg-gray-800/50 rounded-lg border border-gray-700 p-6">
                        <div className="flex flex-col md:flex-row justify-between md:items-center mb-4 gap-4">
                            <h3 className="text-2xl font-semibold">Your Documents</h3>
                            <div className="relative w-full md:w-auto md:max-w-xs">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                                <Input type="text" placeholder="Search by title or hash..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-gray-700 border-gray-600" />
                            </div>
                        </div>
                        <div className="space-y-4">
                            {loading && documents.length === 0 ? (
                                <p className="text-gray-400 text-center py-4">Loading documents...</p>
                            ) : documents.length > 0 ? documents.map(doc => (
                                <div key={doc.id} className="bg-gray-800 p-4 rounded-md">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h4 className="font-semibold text-lg">{doc.title || "Untitled Document"}</h4>
                                            <Button variant="ghost" size="icon" className="h-6 w-6 text-gray-400 hover:text-white" onClick={() => openEditModal(doc)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                        </div>
                                        <div className="flex-shrink-0 flex items-center gap-2">
                                            {doc.status === 'PENDING' && (
                                                <Button onClick={() => openSignModal(doc)}>
                                                    <KeyRound className="h-4 w-4 mr-2" /> Sign Document
                                                </Button>
                                            )}
                                            {doc.status === 'CERTIFIED' && (
                                                <Button onClick={() => handleDownloadCertificate(doc.id)} disabled={downloadingId === doc.id} className="bg-purple-600 hover:bg-purple-700">
                                                    {downloadingId === doc.id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                                                    {downloadingId === doc.id ? 'Preparing...' : 'Download Certificate'}
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-2">
                                        <p className="font-mono text-sm text-gray-400 break-all">HASH: {doc.file_hash}</p>
                                        <div className="flex items-center gap-4 mt-2">
                                            <p className={`text-xs font-bold px-2 py-1 rounded-full ${doc.status === 'CERTIFIED' ? 'bg-green-900/50 text-green-300' : 'bg-yellow-900/50 text-yellow-300'}`}>
                                                {doc.status}
                                            </p>
                                            <AnalysisStatusBadge analysis={doc.fraud_analysis} />
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-gray-400 text-center py-4">No documents found.</p>
                            )}
                        </div>
                    </div>
                </main>
            ) : (
                <main className="p-8 text-center">
                    <p className="text-gray-400">Could not load user data. Please try logging in again.</p>
                </main>
            )}

            {/* Modals */}
            <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
                <DialogContent className="bg-gray-800 border-gray-700 text-white">
                    <DialogHeader><DialogTitle>Edit Document Title</DialogTitle><DialogDescription>Give your document a memorable title for easy identification.</DialogDescription></DialogHeader>
                    <div className="py-4"><Label htmlFor="title" className="text-gray-300">Document Title</Label><Input id="title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="bg-gray-700 border-gray-600 mt-2" /></div>
                    <DialogFooter><Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button><Button onClick={handleUpdateTitle}>Save Changes</Button></DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={isAnalysisModalOpen} onOpenChange={setIsAnalysisModalOpen}>
                <DialogContent className="bg-gray-800 border-gray-700 text-white">
                    <DialogHeader><DialogTitle>Fraud Analysis Report</DialogTitle><DialogDescription>This is an automated analysis of the document's metadata and structure.</DialogDescription></DialogHeader>
                    <div className="space-y-4 py-4">{selectedAnalysis ? (<div><h3 className="font-bold text-lg mb-2">Suspicion Score: <span className={selectedAnalysis.score > 60 ? 'text-red-500' : selectedAnalysis.score > 30 ? 'text-yellow-400' : selectedAnalysis.score >= 0 ? 'text-green-400' : 'text-gray-400'}>{selectedAnalysis.score === -2 ? ' In Progress' : selectedAnalysis.score >= 0 ? ` ${selectedAnalysis.score}/100` : ' N/A'}</span></h3><ul className="space-y-2 list-disc list-inside text-gray-300">{selectedAnalysis.flags.map((flag, index) => (<li key={index}>{flag}</li>))}</ul></div>) : (<p>Loading analysis details...</p>)}</div>
                </DialogContent>
            </Dialog>
            <Dialog open={isSignModalOpen} onOpenChange={setIsSignModalOpen}>
                <DialogContent className="bg-gray-800 border-gray-700 text-white">
                    <DialogHeader><DialogTitle>Confirm Signature</DialogTitle><DialogDescription>To certify this document, please enter your password. This action is irreversible.</DialogDescription></DialogHeader>
                    <div className="space-y-4 py-4"><div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-gray-700 border-gray-600" /></div>{signError && <p className="text-red-400 text-sm">{signError}</p>}</div>
                    <DialogFooter><Button variant="outline" onClick={() => setIsSignModalOpen(false)}>Cancel</Button><Button onClick={handleSignDocument} disabled={isSigning}>{isSigning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />} Confirm & Sign</Button></DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default DashboardPage;