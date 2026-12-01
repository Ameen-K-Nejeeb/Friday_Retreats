import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, updateProfileState } from '../features/auth/authSlice';

const StaffLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const { token, role, email, fullName, avatarUrl, roleDisplay } = useSelector(
        (state) => state.auth
    );

    const [permissions, setPermissions] = useState([]);
    const [permsLoaded, setPermsLoaded] = useState(false);

    const loadStaffProfile = useCallback(async () => {
        if (!token) return;
        try {
            const res = await axios.get('http://127.0.0.1:8000/api/accounts/staff/profile/', {
                headers: { Authorization: `Bearer ${token}` },
            });
            setPermissions(res.data.permissions || []);
            dispatch(
                updateProfileState({
                    fullName: res.data.full_name,
                    email: res.data.email,
                    avatarUrl: res.data.avatar_url,
                    roleDisplay: res.data.role_display,
                    role: res.data.role,
                    permissions: res.data.permissions || [],
                })
            );
        } catch (err) {
            console.error('Failed to sync staff sidebar profile:', err);
        } finally {
            setPermsLoaded(true);
        }
    }, [token, dispatch]);

    // Sync role & permissions on initial load and every route change
    useEffect(() => {
        loadStaffProfile();
    }, [loadStaffProfile, location.pathname]);

    // Re-sync automatically on tab focus and every 15 seconds while visible
    useEffect(() => {
        window.addEventListener('focus', loadStaffProfile);
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                loadStaffProfile();
            }
        }, 15000);

        return () => {
            window.removeEventListener('focus', loadStaffProfile);
            clearInterval(intervalId);
        };
    }, [loadStaffProfile]);

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login', { replace: true });
    };

    const isSuperAccess = role === 'ADMIN';
    const isDefaultStaffWithoutCustomRole =
        permsLoaded &&
        permissions.length === 0 &&
        (!roleDisplay || roleDisplay === 'Operations Staff' || roleDisplay === 'Staff');

    const normalizedPerms = permissions.map((code) => String(code).toLowerCase());

    const hasPermission = (code) => {
        if (isSuperAccess || isDefaultStaffWithoutCustomRole) return true;
        return normalizedPerms.includes(String(code).toLowerCase());
    };

    const hasModuleKeyword = (keywords) => {
        if (isSuperAccess || isDefaultStaffWithoutCustomRole) return true;
        return normalizedPerms.some((code) =>
            keywords.some((kw) => code.includes(kw))
        );
    };

    const canViewPackages = hasModuleKeyword(['package']);
    const canViewHotels = hasModuleKeyword(['hotel', 'room', 'inventory']);
    const canViewBookings = hasModuleKeyword(['booking']);
    const canViewCustomers = hasModuleKeyword(['customer', 'guest', 'user']);
    const canViewFinance = hasModuleKeyword([
        'billing.invoices',
        'billing.refunds',
        'finance',
        'payment',
        'refund',
        'invoice',
    ]);
    const canViewSupport = hasModuleKeyword(['support', 'ticket']);
    const canViewReports = hasModuleKeyword(['report', 'audit', 'ledger']);

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition ${
            isActive
                ? 'bg-[#f47c75] text-[#2d0c0d] font-semibold shadow-2xs'
                : 'text-gray-600 hover:bg-[#f3ece8] hover:text-gray-900'
        }`;

    const displayName = fullName || (email ? email.split('@')[0] : 'Staff');
    const initials = (displayName?.[0] || 'S').toUpperCase();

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
                            Operations Portal
                        </p>
                    </div>

                    {/* Dynamic Staff Profile Card */}
                    <div
                        onClick={() => navigate('/staff/profile')}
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
                            {roleDisplay || 'Operations Staff'}
                        </span>
                    </div>

                    {/* Primary Navigation (Filtered by Assigned Role Permissions) */}
                    <nav className="space-y-1">
                        <NavLink to="/staff/dashboard" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                            <span>Overview</span>
                        </NavLink>

                        {canViewPackages && (
                            <NavLink to="/staff/packages" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <span>Packages</span>
                            </NavLink>
                        )}

                        {canViewHotels && (
                            <NavLink to="/staff/hotels" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span>Hotels &amp; Rooms</span>
                            </NavLink>
                        )}

                        {canViewBookings && (
                            <NavLink to="/staff/bookings" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span>Bookings</span>
                            </NavLink>
                        )}

                        {canViewCustomers && (
                            <NavLink to="/staff/customers" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <span>Customers</span>
                            </NavLink>
                        )}

                        {canViewFinance && (
                            <NavLink to="/staff/finance" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span>Finance &amp; Refunds</span>
                            </NavLink>
                        )}

                        {canViewSupport && (
                            <NavLink to="/staff/support" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <span>Support</span>
                            </NavLink>
                        )}

                        {canViewReports && (
                            <NavLink to="/staff/reports" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                </svg>
                                <span>Reports</span>
                            </NavLink>
                        )}
                    </nav>
                </div>

                {/* Bottom Staff Profile & Sign Out */}
                <div className="p-5 pt-3 border-t border-[#e8ded9] space-y-1">
                    <NavLink to="/staff/profile" className={navLinkClass}>
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Staff Profile</span>
                    </NavLink>

                    <button
                        type="button"
                        onClick={handleLogout}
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
                <header className="h-16 bg-[#fdfbf9] border-b border-[#ece3df] px-8 flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[#5a1c1d]">
                        Friday Retreats Operations
                    </h2>
                    <button
                        type="button"
                        onClick={() => navigate('/staff/profile')}
                        title={displayName}
                        className="w-8 h-8 rounded-full overflow-hidden bg-[#5a1c1d] text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                    >
                        {avatarUrl ? (
                            <img
                                src={avatarUrl}
                                alt={displayName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            initials
                        )}
                    </button>
                </header>

                <Outlet
                    context={{
                        permissions,
                        hasPermission,
                        canViewPackages,
                        canViewHotels,
                        canViewBookings,
                        canViewCustomers,
                        canViewFinance,
                        canViewSupport,
                        canViewReports,
                    }}
                />
            </div>
        </div>
        
    );
};

export default StaffLayout;