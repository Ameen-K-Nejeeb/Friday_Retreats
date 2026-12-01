import React, { useEffect } from 'react';
import axios from 'axios';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfileState } from '../features/auth/authSlice';

const AdminLayout = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { token, email, fullName, avatarUrl, roleDisplay } = useSelector(
        (state) => state.auth
    );

    // Sync sidebar name & avatar from backend on initial load
    useEffect(() => {
        const loadAdminProfile = async () => {
            if (!token) return;
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/admin/profile/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                dispatch(
                    updateProfileState({
                        fullName: res.data.full_name,
                        email: res.data.email,
                        avatarUrl: res.data.avatar_url,
                        roleDisplay: res.data.role_display,
                    })
                );
            } catch (err) {
                console.error('Failed to sync admin sidebar profile:', err);
            }
        };
        loadAdminProfile();
    }, [token, dispatch]);

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition ${
            isActive
                ? 'bg-[#f47c75] text-[#2d0c0d] font-semibold shadow-2xs'
                : 'text-gray-600 hover:bg-[#f3ece8] hover:text-gray-900'
        }`;

    const displayName = fullName || (email ? email.split('@')[0] : 'Admin');
    const initials = (displayName?.[0] || 'A').toUpperCase();

    return (
        <div className="min-h-screen flex bg-[#faf7f5] text-gray-900">
            {/* Left Sidebar */}
            <aside className="w-60 bg-[#f7f2ef] border-r border-[#e8ded9] flex flex-col justify-between shrink-0">
                <div className="p-5">
                    {/* Brand Header */}
                    <div className="mb-6">
                        <h1 className="text-lg font-bold text-[#5a1c1d] tracking-tight leading-none">
                            Friday Retreats
                        </h1>
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-400 mt-1">
                            Staff Portal
                        </p>
                    </div>

                    {/* Dynamic Admin Profile Card */}
                    <div
                        onClick={() => navigate('/admin/profile')}
                        className="flex flex-col items-center text-center mb-6 pb-5 border-b border-[#e8ded9] cursor-pointer group"
                    >
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#e6dcd8] bg-[#f4e6e6] text-[#5a1c1d] flex items-center justify-center text-lg font-bold mb-2.5 group-hover:border-[#5a1c1d] transition">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                    }}
                                />
                            ) : (
                                initials
                            )}
                        </div>

                        <p className="text-[14px] font-bold text-gray-900 leading-snug capitalize">
                            {displayName}
                        </p>
                        <span className="mt-1 px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#f4e6e6] text-[#5a1c1d]">
                            {roleDisplay || 'Administrator'}
                        </span>
                    </div>

                    {/* Primary Navigation */}
                    <nav className="space-y-1">
                        <NavLink to="/admin/dashboard" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                            <span>Overview</span>
                        </NavLink>

                        <NavLink to="/admin/users" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                            <span>People</span>
                        </NavLink>

                        <NavLink to="/admin/packages" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                            <span>Packages</span>
                        </NavLink>

                        <NavLink to="/admin/hotels" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span>Hotels &amp; Rooms</span>
                        </NavLink>

                        <NavLink to="/admin/bookings" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Bookings</span>
                        </NavLink>

                        <NavLink to="/admin/finance" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <span>Finance</span>
                        </NavLink>

                        <NavLink to="/admin/fr-program" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            <span>FR Program</span>
                        </NavLink>

                        <NavLink to="/admin/support" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                            </svg>
                            <span>Support</span>
                        </NavLink>

                        <NavLink to="/admin/reports" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                            <span>Reports</span>
                        </NavLink>
                    </nav>

                    {/* Administration Section */}
                    <div className="pt-5 mt-5 border-t border-[#e8ded9]">
                        <p className="px-3.5 mb-2 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Administration
                        </p>

                        <div className="space-y-1">
                            <NavLink to="/admin/staff" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Staff Management</span>
                            </NavLink>

                            <NavLink to="/admin/roles" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                </svg>
                                <span>Roles &amp; Permissions</span>
                            </NavLink>

                            <NavLink to="/admin/audit-log" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>Audit Log</span>
                            </NavLink>
                        </div>
                    </div>
                </div>

                {/* Bottom Admin Profile & Sign Out */}
                <div className="p-5 pt-3 border-t border-[#e8ded9] space-y-1">
                    <NavLink to="/admin/profile" className={navLinkClass}>
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Admin Profile</span>
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => navigate('/admin/sign-out')}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
                    >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <Outlet />
            </div>
        </div>
    );
};

export default AdminLayout;