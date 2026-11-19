import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

const AdminInviteStaff = () => {
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);

    const [roles, setRoles] = useState([]);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [assignedRoleId, setAssignedRoleId] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRoles = async () => {
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/admin/roles/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const activeRoles = (res.data.roles || []).filter((r) => r.is_active);
                setRoles(activeRoles);
                // Default to Hotel Staff if present
                const defaultHotel = activeRoles.find((r) => r.base_role === 'HOTEL_STAFF');
                if (defaultHotel) {
                    setAssignedRoleId(String(defaultHotel.id));
                } else if (activeRoles.length > 0) {
                    setAssignedRoleId(String(activeRoles[0].id));
                }
            } catch (err) {
                console.error('Failed to load roles:', err);
            }
        };
        fetchRoles();
    }, [token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            await axios.post(
                'http://127.0.0.1:8000/api/accounts/admin/staff/invite/',
                {
                    full_name: fullName,
                    email,
                    phone_number: phoneNumber,
                    assigned_role_id: assignedRoleId ? Number(assignedRoleId) : null,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            navigate('/admin/staff');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to send invitation.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex-1 flex flex-col">
            <header className="h-16 bg-white border-b border-gray-100 px-8 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#5a1c1d]">Friday Retreats Admin</h2>
                <div className="text-[12px] text-gray-400">Staff Onboarding</div>
            </header>

            <main className="p-8 max-w-2xl w-full mx-auto">
                <div className="text-[12px] text-gray-400 mb-3 flex items-center gap-2">
                    <Link to="/admin/staff" className="hover:text-[#5a1c1d]">
                        Staff Management
                    </Link>
                    <span>&rsaquo;</span>
                    <span className="text-gray-800 font-medium">Invite Staff</span>
                </div>

                <div className="bg-white rounded-2xl border border-[#ece6e2] p-8 shadow-xs">
                    <h1 className="text-xl font-bold text-gray-900 mb-1">Invite New Staff Member</h1>
                    <p className="text-[12px] text-gray-500 mb-6">
                        Send a 24-hour activation link and assign a permission role.
                    </p>

                    {error && (
                        <div className="p-3 mb-5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                Full Name *
                            </label>
                            <input
                                type="text"
                                required
                                placeholder="e.g., Rahul Nair"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                Email Address *
                            </label>
                            <input
                                type="email"
                                required
                                placeholder="rahul@fridayretreats.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                Phone Number
                            </label>
                            <input
                                type="tel"
                                placeholder="+91 98765 43210"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1.5">
                                Assigned Role &amp; Permissions *
                            </label>
                            <select
                                required
                                value={assignedRoleId}
                                onChange={(e) => setAssignedRoleId(e.target.value)}
                                className="w-full px-3.5 py-2.5 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            >
                                {roles.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name} ({r.permissions_count} permissions)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                            <Link
                                to="/admin/staff"
                                className="px-4 py-2 text-[12px] font-semibold text-gray-500 hover:text-gray-800"
                            >
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-5 py-2.5 text-[12px] font-semibold text-white bg-[#5a1c1d] hover:bg-[#451415] disabled:opacity-60 rounded-lg transition cursor-pointer"
                            >
                                {loading ? 'Sending Invite...' : 'Send Invitation'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
};

export default AdminInviteStaff;