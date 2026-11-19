import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const AdminRolesPermissions = () => {
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);

    const [stats, setStats] = useState({
        total_roles: 0,
        active_roles: 0,
        custom_roles: 0,
        staff_assigned: 0,
        total_permissions: 0,
    });
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [openMenuId, setOpenMenuId] = useState(null);

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const res = await axios.get('http://127.0.0.1:8000/api/accounts/admin/roles/', {
                headers: { Authorization: `Bearer ${token}` },
            });
            setStats(res.data.stats);
            setRoles(res.data.roles);
        } catch (err) {
            console.error('Failed to fetch roles:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRoles();
    }, [token]);

    const handleToggleActive = async (role) => {
        setOpenMenuId(null);
        try {
            await axios.patch(
                `http://127.0.0.1:8000/api/accounts/admin/roles/${role.id}/`,
                { is_active: !role.is_active },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            fetchRoles();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update role status.');
        }
    };

    const handleDeleteRole = async (role) => {
        setOpenMenuId(null);
        if (!window.confirm(`Delete custom role "${role.name}"? Assigned staff will keep their base access.`)) {
            return;
        }
        try {
            await axios.delete(`http://127.0.0.1:8000/api/accounts/admin/roles/${role.id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            fetchRoles();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete role.');
        }
    };

    return (
        <div className="flex-1 flex flex-col">
            {/* Top Bar */}
            <header className="h-16 bg-white border-b border-gray-100 px-8 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#5a1c1d]">Friday Retreats Admin</h2>
                <div className="text-[12px] text-gray-400">Access Control &amp; Permissions</div>
            </header>

            <main className="p-8 max-w-6xl w-full mx-auto">
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                            Roles &amp; Permissions
                        </h1>
                        <p className="text-[12px] text-gray-500 mt-0.5">
                            Control what each staff role can access and perform.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate('/admin/roles/create')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-semibold text-white bg-[#5a1c1d] hover:bg-[#451415] rounded-lg transition cursor-pointer"
                    >
                        <span>+</span>
                        <span>Create Role</span>
                    </button>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white rounded-xl border border-[#ece6e2] p-5 shadow-xs">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-2">
                            Total Roles
                        </p>
                        <p className="text-2xl font-bold text-[#5a1c1d]">{stats.total_roles}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#ece6e2] p-5 shadow-xs">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-2">
                            Active Roles
                        </p>
                        <p className="text-2xl font-bold text-[#9e2a2b]">{stats.active_roles}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#ece6e2] p-5 shadow-xs">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-2">
                            Custom Roles
                        </p>
                        <p className="text-2xl font-bold text-gray-800">{stats.custom_roles}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-[#ece6e2] p-5 shadow-xs">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mb-2">
                            Staff Assigned
                        </p>
                        <p className="text-2xl font-bold text-[#5a1c1d]">{stats.staff_assigned}</p>
                    </div>
                </div>

                {/* Configured Roles Section */}
                <h2 className="text-base font-bold text-gray-900 mb-4">Configured Roles</h2>

                {loading ? (
                    <div className="bg-white rounded-xl border border-[#ece6e2] p-12 text-center text-sm text-gray-400">
                        Loading configured roles...
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {roles.map((role) => {
                            const isAllPermissions =
                                role.base_role === 'ADMIN' && !role.is_custom;

                            return (
                                <div
                                    key={role.id}
                                    className="bg-white rounded-2xl border border-[#ece6e2] p-6 shadow-xs flex flex-col justify-between relative"
                                >
                                    <div>
                                        {/* Top Row: Icon + Status Pill */}
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-[#f4e6e6] text-[#5a1c1d] flex items-center justify-center">
                                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                </svg>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                {role.is_custom && (
                                                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-gray-100 text-gray-600">
                                                        CUSTOM
                                                    </span>
                                                )}
                                                <span
                                                    className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                                                        role.is_active
                                                            ? 'bg-[#fdf2f2] text-[#9e2a2b]'
                                                            : 'bg-gray-100 text-gray-500'
                                                    }`}
                                                >
                                                    {role.is_active ? 'Active' : 'Inactive'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Role Name & Description */}
                                        <h3 className="text-base font-bold text-gray-900 mb-1.5">
                                            {role.name}
                                        </h3>
                                        <p className="text-[12px] text-gray-500 leading-relaxed mb-6 line-clamp-2">
                                            {role.description || 'No description provided.'}
                                        </p>
                                    </div>

                                    <div>
                                        {/* Staff & Permissions Counters */}
                                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100 mb-4">
                                            <div>
                                                <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400">
                                                    Staff
                                                </p>
                                                <p className="text-sm font-bold text-gray-900 mt-0.5">
                                                    {role.staff_count}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400">
                                                    Permissions
                                                </p>
                                                <p className="text-sm font-bold text-gray-900 mt-0.5">
                                                    {isAllPermissions
                                                        ? `All (${stats.total_permissions})`
                                                        : role.permissions_count}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Edit & More Menu */}
                                        <div className="flex items-center gap-2 relative">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/admin/roles/${role.id}/edit`)}
                                                className="flex-1 py-2 text-[12px] font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition cursor-pointer"
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setOpenMenuId(openMenuId === role.id ? null : role.id)
                                                }
                                                className="w-9 h-9 flex items-center justify-center border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 cursor-pointer"
                                            >
                                                &#8942;
                                            </button>

                                            {openMenuId === role.id && (
                                                <div className="absolute right-0 bottom-11 z-20 w-40 bg-white rounded-xl shadow-lg border border-gray-100 py-1.5 text-[12px]">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleActive(role)}
                                                        className="w-full text-left px-3.5 py-2 text-gray-700 hover:bg-gray-50 cursor-pointer"
                                                    >
                                                        {role.is_active ? 'Deactivate Role' : 'Activate Role'}
                                                    </button>
                                                    {role.is_custom && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteRole(role)}
                                                            className="w-full text-left px-3.5 py-2 text-red-600 hover:bg-red-50 cursor-pointer"
                                                        >
                                                            Delete Role
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminRolesPermissions;