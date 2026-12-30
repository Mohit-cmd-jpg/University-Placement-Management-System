import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import AdminSectionOTPModal from '../../components/AdminSectionOTPModal';
import { adminAPI, studentAPI, recruiterAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminManagement = () => {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [promoting, setPromoting] = useState(false);
    
    // OTP State
    const [otpModalOpen, setOtpModalOpen] = useState(false);
    const [hasAccess, setHasAccess] = useState(false);
    const [accessExpiresAt, setAccessExpiresAt] = useState(null);
    const [checkingAccess, setCheckingAccess] = useState(true);

    useEffect(() => {
        checkAdminSectionAccess();
    }, []);

    const checkAdminSectionAccess = async () => {
        try {
            setCheckingAccess(true);
            const res = await adminAPI.checkAdminSectionAccess();
            if (res.data.hasAccess) {
                setHasAccess(true);
                if (res.data.accessExpiresAt) {
                    setAccessExpiresAt(new Date(res.data.accessExpiresAt));
                }
                fetchAdmins();
            } else {
                setHasAccess(false);
                setOtpModalOpen(true);
            }
        } catch (error) {
            // If no access, show OTP modal
            if (error.response?.status === 403) {
                setHasAccess(false);
                setOtpModalOpen(true);
            } else {
                console.error('Error checking access:', error);
                toast.error('Error verifying access');
            }
        } finally {
            setCheckingAccess(false);
            setLoading(false);
        }
    };

    const fetchAdmins = async () => {
        try {
            setLoading(true);
            const res = await adminAPI.getAdmins();
            setAdmins(res.data);
        } catch (error) {
            // If 403, OTP session expired
            if (error.response?.status === 403) {
                toast.error('Your verification session has expired. Please verify again.');
                setHasAccess(false);
                setOtpModalOpen(true);
            } else {
                toast.error('Error loading admins');
            }
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (query) => {
        setSearchQuery(query);
        
        if (query.trim().length < 2) {
            setSearchResults([]);
            return;
        }

        try {
            setSearching(true);
            // Search in both students and recruiters
            const [studentsRes, recruitersRes] = await Promise.all([
                studentAPI.getAll(),
                recruiterAPI.getAll()
            ]);

            const allUsers = [
                ...studentsRes.data.map(s => ({ ...s, userType: 'student' })),
                ...recruitersRes.data.map(r => ({ ...r, userType: 'recruiter' }))
            ];

            // Filter out admins from search results
            const results = allUsers.filter(user => 
                user.role !== 'admin' && (
                    user.name.toLowerCase().includes(query.toLowerCase()) ||
                    user.email.toLowerCase().includes(query.toLowerCase())
                )
            );

            setSearchResults(results.slice(0, 10)); // Limit to 10 results
        } catch (error) {
            console.error('Error searching users:', error);
        } finally {
            setSearching(false);
        }
    };

    const handlePromoteAdmin = async () => {
        if (!selectedUser) {
            toast.error('Please select a user');
            return;
        }

        try {
            setPromoting(true);
            await adminAPI.promoteToAdmin(selectedUser._id);
            toast.success(`${selectedUser.name} has been promoted to admin`);
            
            // Refresh admins list
            await fetchAdmins();
            
            // Reset modal
            setSelectedUser(null);
            setSearchQuery('');
            setSearchResults([]);
            setShowAddModal(false);
        } catch (error) {
            if (error.response?.status === 403) {
                toast.error('Your verification session has expired. Please verify again.');
                setHasAccess(false);
                setOtpModalOpen(true);
            } else {
                toast.error('Error promoting user to admin');
            }
            console.error(error);
        } finally {
            setPromoting(false);
        }
    };

    const handleRemoveAdmin = async (adminId, adminName) => {
        if (!window.confirm(`Are you sure you want to remove admin privileges from ${adminName}?`)) {
            return;
        }

        try {
            await adminAPI.removeAdmin(adminId);
            toast.success(`Admin privileges revoked for ${adminName}`);
            await fetchAdmins();
        } catch (error) {
            if (error.response?.status === 403) {
                toast.error('Your verification session has expired. Please verify again.');
                setHasAccess(false);
                setOtpModalOpen(true);
            } else {
                toast.error('Error removing admin privileges');
            }
            console.error(error);
        }
    };

    const handleOTPVerified = async () => {
        setOtpModalOpen(false);
        setHasAccess(true);
        toast.success('Verified');
        await checkAdminSectionAccess();
    };

    if (checkingAccess || (hasAccess && loading)) return <PageLoader title="Admins" />;

    if (!hasAccess) {
        return (
            <Layout title="Admins">
                <AdminSectionOTPModal isOpen={otpModalOpen} onVerified={handleOTPVerified} />
                {!otpModalOpen && (
                    <div className="empty-state">
                        <h3>Could not check your access</h3>
                        <button type="button" className="btn mt-2" onClick={checkAdminSectionAccess}>Try again</button>
                    </div>
                )}
            </Layout>
        );
    }

    const closeAdd = () => {
        setShowAddModal(false);
        setSearchQuery('');
        setSearchResults([]);
        setSelectedUser(null);
    };

    return (
        <Layout title="Admins">
            <div className="fade-in">
                <div className="toolbar">
                    <div>
                        <p className="muted">Admins can see and change everything here.{accessExpiresAt && ` Your access ends at ${accessExpiresAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}.`}</p>
                    </div>
                    <button type="button" onClick={() => setShowAddModal(true)} className="btn btn-primary">Add admin</button>
                </div>

                {admins.length === 0 ? <div className="empty-state"><h3>No admins found</h3></div> : (
                    <div className="table-container">
                        <table className="responsive-table">
                            <thead><tr><th>Name</th><th>Email</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead>
                            <tbody>
                                {admins.map((admin) => (
                                    <tr key={admin._id}>
                                        <td data-label="Name"><strong>{admin.name}</strong></td>
                                        <td data-label="Email">{admin.email}</td>
                                        <td data-label="Added">{new Date(admin.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                        <td>
                                            <div className="row-actions">
                                                {admins.length > 1
                                                    ? <button type="button" onClick={() => handleRemoveAdmin(admin._id, admin.name)} className="btn btn-sm btn-outline-danger">Remove</button>
                                                    : <span className="muted">The last admin cannot be removed</span>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {showAddModal && (
                <Modal
                    title="Add an admin"
                    onClose={closeAdd}
                    locked={promoting}
                    actions={(
                        <>
                            <button type="button" onClick={closeAdd} className="btn" disabled={promoting}>Cancel</button>
                            <button type="button" onClick={handlePromoteAdmin} className="btn btn-primary" disabled={!selectedUser || promoting}>
                                {promoting ? 'Adding...' : selectedUser ? `Make ${selectedUser.name.split(' ')[0]} an admin` : 'Make admin'}
                            </button>
                        </>
                    )}
                >
                    <div className="form-group">
                        <label htmlFor="admin-search">Find a student or recruiter</label>
                        <input id="admin-search" type="search" value={searchQuery} onChange={(e) => handleSearch(e.target.value)} placeholder="Name or email" />
                    </div>
                    {searching && searchResults.length === 0 && <p className="muted">Searching...</p>}
                    {searchResults.length > 0 && (
                        <div className="pick-list">
                            {searchResults.map((user) => (
                                <button key={user._id} type="button" className="pick" aria-pressed={selectedUser?._id === user._id} onClick={() => setSelectedUser(user)}>
                                    <strong>{user.name}</strong>
                                    <span className="muted">{user.email}, {user.userType}{user.recruiterProfile?.company ? ` at ${user.recruiterProfile.company}` : ''}</span>
                                </button>
                            ))}
                        </div>
                    )}
                    {searchQuery.trim().length > 1 && searchResults.length === 0 && !searching && <p className="muted">No one matches "{searchQuery}".</p>}
                </Modal>
            )}
        </Layout>
    );
};

export default AdminManagement;
