import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { toast } from 'sonner';

// ICONS
import { Loader2, Users, UserPlus, Trash2, Home, KeyRound, Copy, Eye, EyeOff, RefreshCw, MoreVertical } from 'lucide-react';

// SHADCN UI COMPONENTS
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

const TeamManagementPage = () => {
    // --- STATE MANAGEMENT ---
    const [team, setTeam] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentUserRole, setCurrentUserRole] = useState(null); // State for the current user's role

    // Form states
    const [newTeamName, setNewTeamName] = useState('');
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteMessage, setInviteMessage] = useState({ type: '', text: '' });
    
    // Dialog states
    const [isRemoveAlertOpen, setIsRemoveAlertOpen] = useState(false);
    const [memberToRemove, setMemberToRemove] = useState(null);
    
    // API Key states
    const [apiKeyPrefix, setApiKeyPrefix] = useState('');
    const [revealedApiKey, setRevealedApiKey] = useState('');
    const [isKeyRevealed, setIsKeyRevealed] = useState(false);
    const [isKeyLoading, setIsKeyLoading] = useState(false);

    // --- SIDE EFFECTS ---
    useEffect(() => {
        const fetchTeamData = async () => {
            setLoading(true);
            try {
                const profileResponse = await apiClient.get('/api/users/profile/');
                const currentUserId = profileResponse.data.id;

                const teamResponse = await apiClient.get('/api/teams/');
                
                if (teamResponse.status === 200 && teamResponse.data.length > 0) {
                    const currentTeam = teamResponse.data[0];
                    setTeam(currentTeam);

                    const myMembership = currentTeam.members.find(m => m.user.id === currentUserId);
                    if (myMembership) {
                        const myRole = myMembership.role;
                        setCurrentUserRole(myRole);

                        if (myRole === 'OWNER') {
                            const keyResponse = await apiClient.get('/api/keys/');
                            setApiKeyPrefix(keyResponse.data.prefix);
                        }
                    }
                } else {
                    setTeam(null);
                }
            } catch (err) {
                 console.error("Fetch team error:", err);
                 setError('Failed to fetch team data.');
            } finally {
                setLoading(false); 
            }
        };
        fetchTeamData();
    }, []);

    // --- ACTION HANDLERS ---
    const handleCreateTeam = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const response = await apiClient.post('/api/teams/', { name: newTeamName });
            // Manually add the owner to the members list on the frontend for immediate UI update
            const newTeamData = {
                ...response.data,
                members: [{
                    user: response.data.owner,
                    role: 'OWNER',
                    date_joined: new Date().toISOString()
                }]
            };
            setTeam(newTeamData);
            setCurrentUserRole('OWNER');
            setNewTeamName('');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create team.');
        }
    };

    const handleInviteMember = async (e) => {
        e.preventDefault();
        setInviteMessage({ type: 'info', text: 'Sending invitation...' });
        try {
            const response = await apiClient.post('/api/teams/invite/', { email: inviteEmail });
            setTeam(response.data);
            setInviteMessage({ type: 'success', text: `Successfully invited ${inviteEmail}.` });
            setInviteEmail('');
        } catch (err) {
            setInviteMessage({ type: 'error', text: err.response?.data?.error || 'Failed to send invitation.' });
        }
    };

    const handleRemoveMember = async () => {
        if (!memberToRemove) return;
        try {
            await apiClient.delete(`/api/teams/members/${memberToRemove.id}/`);
            setTeam(prevTeam => ({
                ...prevTeam,
                members: prevTeam.members.filter(m => m.user.id !== memberToRemove.id)
            }));
            toast.success(`${memberToRemove.username} has been removed from the team.`);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to remove member.');
        } finally {
            setIsRemoveAlertOpen(false);
            setMemberToRemove(null);
        }
    };

    const handleToggleRevealKey = () => {
        if (isKeyRevealed) {
            setIsKeyRevealed(false);
            return;
        }
        toast.info("For security, a new key will be generated to be revealed.", {
            description: "This will invalidate your current API key.",
            action: { label: "Proceed", onClick: () => handleRegenerateKey(true) },
        });
    };

    const handleRegenerateKey = async (revealAfter = false) => {
        setIsKeyLoading(true);
        try {
            const response = await apiClient.post('/api/keys/');
            const newKey = response.data.api_key;
            setRevealedApiKey(newKey);
            setApiKeyPrefix(newKey.split('_').slice(0, 2).join('_'));
            if (revealAfter) setIsKeyRevealed(true);
            toast.success("New API Key generated successfully!");
        } catch (err) {
            toast.error("Failed to regenerate API key.");
        } finally {
            setIsKeyLoading(false);
        }
    };

    const handleCopyToClipboard = () => {
        if (!isKeyRevealed || !revealedApiKey) return;
        navigator.clipboard.writeText(revealedApiKey);
        toast.success("API Key copied to clipboard!");
    };

    const handleRoleChange = async (memberId, newRole) => {
        try {
            const response = await apiClient.patch(`/api/teams/members/${memberId}/`, { role: newRole });
            setTeam(response.data);
            toast.success("Member role updated successfully.");
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to update role.");
        }
    };

    // --- RENDER LOGIC ---

    if (loading) {
        return <div className="min-h-screen bg-gray-900 flex justify-center items-center"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
    }

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <Link to="/dashboard" className="inline-flex items-center text-blue-400 hover:underline mb-8">
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
            </Link>

            {!team ? (
                <Card className="max-w-md mx-auto bg-gray-800 border-gray-700">
                    <CardHeader>
                        <CardTitle>Create Your Team</CardTitle>
                        <CardDescription>As a Pro subscriber, you can create a team to manage documents collaboratively.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateTeam} className="space-y-4">
                            <Input value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} placeholder="Your Team's Name" required className="bg-gray-700 border-gray-600" />
                            <Button type="submit" className="w-full">Create Team</Button>
                            {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
                        </form>
                    </CardContent>
                </Card>
            ) : (
                <div>
                    <h1 className="text-4xl font-bold mb-2">Manage Team: {team.name}</h1>
                    {currentUserRole === 'OWNER' ? (
                        <p className="text-gray-400 mb-8">Invite members, manage roles, and access your API key.</p>
                    ) : (
                        <p className="text-gray-400 mb-8">You are a {currentUserRole} of this team.</p>
                    )}
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card className="bg-gray-800 border-gray-700 md:col-span-2">
                            <CardHeader><CardTitle>Team Members ({team.members.length})</CardTitle></CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {team.members.map(({ user, role }) => (
                                        <div key={user.id} className="flex justify-between items-center bg-gray-900/50 p-3 rounded-md">
                                            <div>
                                                <p className="font-semibold">{user.username}</p>
                                                <p className="text-xs text-gray-400">{user.email}</p>
                                            </div>
                                            <div className="flex items-center gap-4">
                                                <Badge variant={role === 'OWNER' ? 'default' : 'secondary'} className={role === 'OWNER' ? 'bg-yellow-500 hover:bg-yellow-500' : ''}>{role}</Badge>
                                                {currentUserRole === 'OWNER' && role !== 'OWNER' && (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="bg-gray-800 border-gray-700 text-white">
                                                            <DropdownMenuItem onClick={() => handleRoleChange(user.id, 'ADMIN')}>Make Admin</DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleRoleChange(user.id, 'MEMBER')}>Make Member</DropdownMenuItem>
                                                            <DropdownMenuItem className="text-red-400 focus:bg-red-900/50 focus:text-red-300" onClick={() => { setMemberToRemove(user); setIsRemoveAlertOpen(true); }}>Remove Member</DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                        
                        {currentUserRole === 'OWNER' && (
                            <>
                                <Card className="bg-gray-800 border-gray-700">
                                    <CardHeader><CardTitle>Invite New Member</CardTitle></CardHeader>
                                    <CardContent>
                                        <form onSubmit={handleInviteMember} className="space-y-4">
                                            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="member@example.com" required className="bg-gray-700 border-gray-600" />
                                            <Button type="submit" className="w-full"><UserPlus className="h-4 w-4 mr-2"/>Send Invite</Button>
                                            {inviteMessage.text && (<p className={`text-sm ${inviteMessage.type === 'error' ? 'text-red-400' : 'text-green-400'}`}>{inviteMessage.text}</p>)}
                                        </form>
                                    </CardContent>
                                </Card>
                                
                                <Card className="bg-gray-800 border-gray-700">
                                    <CardHeader><CardTitle>API Access</CardTitle><CardDescription>Use this key to authenticate with the e-Certify API.</CardDescription></CardHeader>
                                    <CardContent>
                                        <div className="flex items-center space-x-2 bg-gray-900/50 p-3 rounded-md">
                                            <KeyRound className="h-5 w-5 text-gray-400 flex-shrink-0" />
                                            <p className="flex-grow font-mono text-sm break-all">{isKeyRevealed ? revealedApiKey : `${apiKeyPrefix}_********************************`}</p>
                                            <Button variant="ghost" size="icon" onClick={handleCopyToClipboard} disabled={!isKeyRevealed}><Copy className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" onClick={handleToggleRevealKey} disabled={isKeyLoading}>{isKeyRevealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</Button>
                                        </div>
                                        <Button onClick={() => handleRegenerateKey(false)} disabled={isKeyLoading} variant="outline" className="mt-4">
                                            {isKeyLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin"/> : <RefreshCw className="h-4 w-4 mr-2"/>}
                                            Regenerate Key
                                        </Button>
                                    </CardContent>
                                </Card>
                            </>
                        )}
                    </div>
                </div>
            )}

            <AlertDialog open={isRemoveAlertOpen} onOpenChange={setIsRemoveAlertOpen}>
                <AlertDialogContent className="bg-gray-800 border-gray-700 text-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>This will remove <span className="font-bold">{memberToRemove?.username}</span> from the team. This action cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRemoveMember} className="bg-red-600 hover:bg-red-700">Confirm & Remove</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

export default TeamManagementPage;