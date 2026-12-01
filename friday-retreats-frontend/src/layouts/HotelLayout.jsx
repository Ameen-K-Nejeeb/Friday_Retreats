import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, updateProfileState } from '../features/auth/authSlice';

const HotelLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const { token, role, email, fullName, avatarUrl, roleDisplay } = useSelector(
        (state) => state.auth
    );

    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [permissions, setPermissions] = useState([]);
    const [permsLoaded, setPermsLoaded] = useState(false);
    const [logoutModalOpen, setLogoutModalOpen] = useState(false);

    const [dashboardData, setDashboardData] = useState({
        manager_name: '',
        hotel_name: 'My Assigned Property',
        kpis: {
            available_rooms: 0,
            todays_checkins: 0,
            todays_checkouts: 0,
            active_bookings: 0,
            blocked_rooms: 0,
        },
        booking_breakdown: { FR_ONLINE: 0, WALK_IN: 0, PHONE: 0, OTHER: 0 },
        upcoming_availability: [],
        upcoming_checkins: [],
        upcoming_checkouts: [],
        alerts: [],
    });

    const fetchHotelOverview = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await axios.get(
                'http://127.0.0.1:8000/api/accounts/hotel/dashboard/overview/',
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setDashboardData((prev) => ({ ...prev, ...res.data }));
        } catch (err) {
            console.error('Failed to fetch hotel dashboard overview:', err);
        } finally {
            setLoading(false);
        }
    }, [token]);

    const loadHotelProfile = useCallback(async () => {
        if (!token) return;
        try {
            const res = await axios.get(
                'http://127.0.0.1:8000/api/accounts/hotel/profile/',
                { headers: { Authorization: `Bearer ${token}` } }
            );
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
            console.error('Failed to sync hotel staff profile:', err);
        } finally {
            setPermsLoaded(true);
        }
    }, [token, dispatch]);

    useEffect(() => {
        fetchHotelOverview();
    }, [fetchHotelOverview]);

    useEffect(() => {
        loadHotelProfile();
    }, [loadHotelProfile, location.pathname]);

    useEffect(() => {
        window.addEventListener('focus', loadHotelProfile);
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                loadHotelProfile();
            }
        }, 15000);

        return () => {
            window.removeEventListener('focus', loadHotelProfile);
            clearInterval(intervalId);
        };
    }, [loadHotelProfile]);

    const confirmLogout = () => {
        setLogoutModalOpen(false);
        dispatch(logout());
        navigate('/login', { replace: true });
    };

    const isSuperAccess = role === 'ADMIN';
    const isDefaultHotelStaffWithoutCustomRole =
        permsLoaded &&
        permissions.length === 0 &&
        (!roleDisplay || roleDisplay === 'Hotel Staff' || roleDisplay === 'Administrator');

    const normalizedPerms = permissions.map((code) => String(code).toLowerCase());

    const hasPermission = (code) => {
        if (isSuperAccess || isDefaultHotelStaffWithoutCustomRole) return true;
        return normalizedPerms.includes(String(code).toLowerCase());
    };

    const hasModuleKeyword = (keywords) => {
        if (isSuperAccess || isDefaultHotelStaffWithoutCustomRole) return true;
        return normalizedPerms.some((code) =>
            keywords.some((kw) => code.includes(kw))
        );
    };

    const canManageBookings = hasModuleKeyword(['booking', 'checkin', 'checkout']);
    const canManageRooms = hasModuleKeyword(['room', 'hotel']);
    const canManageInventory = hasModuleKeyword(['inventory', 'block', 'room']);
    const canManageAvailability = hasModuleKeyword(['availability', 'inventory', 'room']);
    const canManageHotelProfile = hasModuleKeyword(['hotel', 'property']);

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium transition relative ${
            isActive
                ? 'bg-[#6b2224] text-white font-semibold border-l-3 border-[#f47c75]'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
        }`;

    const displayName = fullName || (email ? email.split('@')[0] : 'Hotel Staff');
    const initials = (displayName?.[0] || 'H').toUpperCase();

    return (
        <div className="min-h-screen flex bg-[#faf7f5] text-gray-900">
            {/* Dark Burgundy Left Sidebar */}
            <aside className="w-60 bg-[#4a0e10] text-white flex flex-col justify-between shrink-0">
                <div>
                    <div className="px-5 pt-6 pb-4">
                        <h1 className="text-lg font-bold text-white tracking-tight leading-none">
                            Friday Retreats
                        </h1>
                        <p className="text-[11px] uppercase tracking-wider text-white/60 mt-1">
                            {roleDisplay || 'Staff Portal'}
                        </p>
                    </div>

                    {canManageBookings && (
                        <div className="px-4 mb-5">
                            <button
                                type="button"
                                onClick={() => navigate('/hotel/bookings/new')}
                                className="w-full py-2.5 px-4 bg-[#a84440] hover:bg-[#943834] text-white text-[12px] font-semibold rounded-lg flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                            >
                                <span className="text-base leading-none">+</span>
                                <span>New Booking</span>
                            </button>
                        </div>
                    )}

                    <nav className="space-y-0.5">
                        <NavLink to="/hotel/dashboard" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                            <span>Dashboard</span>
                        </NavLink>

                        {canManageBookings && (
                            <NavLink to="/hotel/bookings" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <span>Bookings</span>
                            </NavLink>
                        )}

                        {canManageRooms && (
                            <NavLink to="/hotel/rooms" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                </svg>
                                <span>Rooms</span>
                            </NavLink>
                        )}

                        {canManageInventory && (
                            <NavLink to="/hotel/inventory" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <span>Inventory</span>
                            </NavLink>
                        )}

                        {canManageAvailability && (
                            <NavLink to="/hotel/availability" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                </svg>
                                <span>Availability</span>
                            </NavLink>
                        )}

                        {canManageHotelProfile && (
                            <NavLink to="/hotel/my-hotel" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span>My Hotel</span>
                            </NavLink>
                        )}

                        <NavLink to="/hotel/account" className={navLinkClass}>
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span>Account</span>
                        </NavLink>
                    </nav>
                </div>

                {/* Bottom Settings & Logout */}
                <div className="py-4 border-t border-white/10 space-y-0.5">
                    <NavLink to="/hotel/settings" className={navLinkClass}>
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Settings</span>
                    </NavLink>

                    <button
                        type="button"
                        onClick={() => setLogoutModalOpen(true)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-medium text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
                    >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Right Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-[#fdfbf9] border-b border-[#ece3df] px-8 flex items-center justify-between gap-4">
                    <h2 className="text-lg font-bold text-[#5a1c1d] truncate">
                        {dashboardData.hotel_name}
                    </h2>

                    <div className="flex items-center gap-4">
                        <div className="relative hidden sm:block w-64">
                            <svg
                                className="w-4 h-4 text-gray-400 absolute left-3 top-2.5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search bookings, guests..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && searchQuery.trim()) {
                                        navigate('/hotel/bookings');
                                    }
                                }}
                                className="w-full pl-9 pr-3.5 py-1.5 text-[12px] bg-[#f4efec] border border-[#e6dcd8] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate('/hotel/dashboard')}
                            title="Alerts & Notifications"
                            className="relative p-1.5 text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {dashboardData.alerts?.length > 0 && (
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 absolute top-1.5 right-1.5" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/hotel/account')}
                            title={displayName}
                            className="w-8 h-8 rounded-full overflow-hidden bg-[#4a0e10] text-white text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer"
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
                    </div>
                </header>

                <Outlet
                    context={{
                        dashboardData,
                        loading,
                        refreshDashboard: fetchHotelOverview,
                        permissions,
                        hasPermission,
                        roleDisplay,
                        searchQuery,
                        setSearchQuery,
                    }}
                />
            </div>

            {/* Figma Logout Confirmation Modal */}
            {logoutModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-sm w-full p-6 text-center shadow-xl space-y-4">
                        <h3 className="text-lg font-bold text-[#4a1516]">Ready to leave?</h3>
                        <p className="text-[13px] text-gray-600 leading-relaxed">
                            Are you sure you want to log out of your Hotel Staff account? You will need to sign in again to access your hotel operations dashboard.
                        </p>
                        <div className="p-3 rounded-xl bg-[#faf7f5] border border-[#ece3df]">
                            <p className="text-[13px] font-bold text-gray-900">{displayName}</p>
                            <p className="text-[11px] text-gray-500">
                                {roleDisplay || 'Hotel Staff'} • {dashboardData.hotel_name}
                            </p>
                        </div>
                        <div className="flex items-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setLogoutModalOpen(false)}
                                className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] hover:bg-[#421314] text-white cursor-pointer"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HotelLayout;