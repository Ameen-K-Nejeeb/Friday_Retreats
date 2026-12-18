import React, { useEffect } from 'react';
import axios from 'axios';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, updateProfileState } from '../features/auth/authSlice';

const UserLayout = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const { token, email, fullName, avatarUrl } = useSelector((state) => state.auth);

    // Sync user name & avatar in Redux on initial load
    useEffect(() => {
        const loadUserProfile = async () => {
            if (!token) return;
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/user/profile/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                dispatch(
                    updateProfileState({
                        fullName: res.data.full_name,
                        email: res.data.email,
                        avatarUrl: res.data.avatar_url,
                    })
                );
            } catch (err) {
                console.error('Failed to sync customer profile:', err);
            }
        };
        loadUserProfile();
    }, [token, dispatch]);

    const handleLogout = () => {
        dispatch(logout());
        navigate('/login', { replace: true });
    };

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium transition relative ${
            isActive
                ? 'bg-[#ede3e1] text-[#4a1516] font-semibold before:content-[""] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-1 before:bg-[#4a1516] before:rounded-r'
                : 'text-gray-600 hover:bg-[#f3ece8] hover:text-gray-900'
        }`;

    const getHeaderTitle = () => {
        if (location.pathname.includes('/packages') || location.pathname.includes('/retreats')) {
            return 'Curated Escapes';
        }
        if (location.pathname.includes('/hotels')) return 'Stay Somewhere Special';
        if (location.pathname.includes('/profile')) return 'Profile';
        if (location.pathname.includes('/trips')) return 'My Trips';
        if (location.pathname.includes('/fr-club')) return 'FR Club';
        if (location.pathname.includes('/referrals')) return 'Referrals';
        if (location.pathname.includes('/payments')) return 'Payments';
        if (location.pathname.includes('/invoices')) return 'Invoices';
        if (location.pathname.includes('/refunds')) return 'Refunds';
        if (location.pathname.includes('/travellers')) return 'Travellers';
        if (location.pathname.includes('/notifications')) return 'Notifications';
        if (location.pathname.includes('/settings')) return 'Settings';
        if (location.pathname.includes('/support')) return 'Help & Support';
        return 'Dashboard';
    };

    const initials = (fullName?.[0] || email?.[0] || 'U').toUpperCase();

    return (
        <div className="min-h-screen flex bg-[#faf7f5] text-gray-900">
            {/* Left Sidebar */}
            <aside className="w-60 bg-[#f7f2ef] border-r border-[#e8ded9] flex flex-col justify-between shrink-0">
                <div className="p-5 overflow-y-auto">
                    {/* Brand Header */}
                    <div
                        onClick={() => navigate('/home')}
                        className="mb-6 px-1 cursor-pointer"
                    >
                        <h1 className="text-[19px] font-extrabold text-[#4a1516] tracking-tight leading-tight uppercase">
                            Friday
                            <br />
                            Retreats
                        </h1>
                        <p className="text-[11px] text-gray-500 mt-1">Customer Portal</p>
                    </div>

                    {/* MAIN */}
                    <div className="mb-5">
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Main
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/account/dashboard" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                </svg>
                                <span>Dashboard</span>
                            </NavLink>
                        </nav>
                    </div>

                    {/* TRAVEL */}
                    <div className="mb-5">
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Travel
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/home" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 6.5l-2.2 5.3-5.3 2.2 2.2-5.3 5.3-2.2z" />
                                </svg>
                                <span>Explore</span>
                            </NavLink>

                            <NavLink to="/account/packages" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                </svg>
                                <span>Packages</span>
                            </NavLink>

                            <NavLink to="/account/hotels" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span>Hotels</span>
                            </NavLink>

                            <NavLink to="/account/trips" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                </svg>
                                <span>My Trips</span>
                            </NavLink>
                        </nav>
                    </div>

                    {/* FR CLUB */}
                    <div className="mb-5">
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            FR Club
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/account/fr-club" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                </svg>
                                <span>FR Club</span>
                            </NavLink>

                            <NavLink to="/account/referrals" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Referrals</span>
                            </NavLink>
                        </nav>
                    </div>

                    {/* PAYMENTS */}
                    <div className="mb-5">
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Payments
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/account/payments" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <span>Payments</span>
                            </NavLink>

                            <NavLink to="/account/invoices" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span>Invoices</span>
                            </NavLink>

                            <NavLink to="/account/refunds" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                                </svg>
                                <span>Refunds</span>
                            </NavLink>
                        </nav>
                    </div>

                    {/* ACCOUNT */}
                    <div className="mb-5">
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Account
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/account/profile" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <span>Profile</span>
                            </NavLink>

                            <NavLink to="/account/travellers" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                </svg>
                                <span>Travellers</span>
                            </NavLink>

                            <NavLink to="/account/notifications" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                </svg>
                                <span>Notifications</span>
                            </NavLink>

                            <NavLink to="/account/settings" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>Settings</span>
                            </NavLink>
                        </nav>
                    </div>

                    {/* SUPPORT */}
                    <div>
                        <p className="px-3.5 mb-1.5 text-[10px] font-bold tracking-wider uppercase text-gray-400">
                            Support
                        </p>
                        <nav className="space-y-0.5">
                            <NavLink to="/account/support" className={navLinkClass}>
                                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>Help &amp; Support</span>
                            </NavLink>
                        </nav>
                    </div>
                </div>

                {/* Bottom Logout */}
                <div className="p-5 pt-3 border-t border-[#e8ded9]">
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
                    >
                        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Right Main Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Top Bar */}
                <header className="h-16 bg-[#fdfbf9] border-b border-[#ece3df] px-8 flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[#14171a]">
                        {getHeaderTitle()}
                    </h2>

                    <div className="flex items-center gap-3.5">
                        <button
                            type="button"
                            onClick={() => navigate('/account/support')}
                            title="Help"
                            className="p-1.5 text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/account/notifications')}
                            title="Notifications"
                            className="p-1.5 text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                        </button>

                        <div
                            onClick={() => navigate('/account/profile')}
                            title={fullName || email}
                            className="w-8 h-8 rounded-full overflow-hidden bg-[#4a1516] text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                initials
                            )}
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <Outlet />
            </div>
        </div>
    );
};

export default UserLayout;