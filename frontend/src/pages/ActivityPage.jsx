// src/pages/ActivityPage.jsx

import { useState, useEffect } from 'react';
import apiClient from '../api/apiClient'
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Loader2, Home, History } from 'lucide-react';

const ActivityPage = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await apiClient.get('/api/audit/');
                setLogs(response.data);
            } catch (error) {
                console.error("Failed to fetch activity logs:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    const formatLogMessage = (log) => {
        const actor = log.actor?.username || 'System';
        switch (log.action_type) {
            case 'USER_REGISTERED':
                return `${actor} registered a new account.`;
            case 'DOCUMENT_UPLOADED':
                return `${actor} uploaded a document with hash: ${log.target_document ? log.target_document.toString().substring(0, 8) : ''}...`;
            case 'DOCUMENT_SIGNED':
                return `${actor} successfully signed document ${log.target_document}.`;
            case 'CERTIFICATE_DOWNLOADED':
                return `${actor} downloaded the certificate for document ${log.target_document}.`;
            case 'DOCUMENT_VERIFIED_SUCCESS':
                return `A verification was performed successfully for document ${log.target_document}.`;
            case 'DOCUMENT_VERIFIED_FAIL':
                return `A failed verification attempt was made for a document. Reason: ${log.details.reason}.`;
            case 'TEAM_CREATED':
                return `${actor} created a new team: ${log.details.team_name}.`;
            case 'TEAM_MEMBER_INVITED':
                return `${actor} invited ${log.target_user.username} to their team.`;
            case 'TEAM_MEMBER_REMOVED':
                return `${actor} removed ${log.target_user.username} from their team.`;
            default:
                return `An action of type ${log.action_type} was performed.`;
        }
    };

    if (loading) {
        return <div className="min-h-screen bg-gray-900 flex justify-center items-center"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-4xl mx-auto">
                <Link to="/dashboard" className="inline-flex items-center text-blue-400 hover:underline mb-8">
                    <Home className="h-4 w-4 mr-2" />
                    Back to Dashboard
                </Link>
                <h1 className="text-4xl font-bold mb-6 flex items-center"><History className="h-8 w-8 mr-3"/>Your Activity Log</h1>
                
                <div className="space-y-6">
                    {logs.length > 0 ? logs.map(log => (
                        <div key={log.id} className="flex items-start">
                            <div className="mr-4 flex-shrink-0">
                                <div className="w-12 h-12 rounded-full bg-gray-700 flex items-center justify-center">
                                    <span className="text-xl font-bold">{log.actor?.username.charAt(0).toUpperCase() || 'S'}</span>
                                </div>
                            </div>
                            <div className="bg-gray-800 p-4 rounded-lg flex-grow">
                                <p className="text-gray-300">{formatLogMessage(log)}</p>
                                <p className="text-xs text-gray-500 mt-1">
                                    {new Date(log.timestamp).toLocaleString()}
                                </p>
                            </div>
                        </div>
                    )) : (
                        <p className="text-gray-400">No activity has been recorded yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ActivityPage;