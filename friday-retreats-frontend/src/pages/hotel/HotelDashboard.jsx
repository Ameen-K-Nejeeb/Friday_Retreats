import React from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useOutletContext } from 'react-router-dom';

const HotelDashboard = () => {
    const navigate = useNavigate();
    const { email } = useSelector((state) => state.auth);
    const { dashboardData, loading } = useOutletContext() || {
        dashboardData: {
            manager_name: '',
            hotel_name: 'My Assigned Property',
            kpis: {
                available_rooms: 0,
                todays_checkins: 0,
                todays_checkouts: 0,
                active_bookings: 0,
                blocked_rooms: 0,
            },
        },
        loading: false,
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 18) return 'Good Afternoon';
        return 'Good Evening';
    };

    const fallbackName = email ? email.split('@')[0] : 'Manager';
    const displayName = dashboardData.manager_name || fallbackName;
    const { kpis, hotel_name } = dashboardData;

    return (
        <main className="p-8 max-w-6xl w-full mx-auto">
            {/* Greeting Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-[#14171a] tracking-tight flex items-center gap-2.5 capitalize">
                    <span>
                        {getGreeting()}, {displayName}
                    </span>
                    <span role="img" aria-label="wave" className="text-2xl">
                        👋
                    </span>
                </h1>
                <p className="text-[13px] text-gray-500 mt-1.5">
                    Here is what is happening at <span className="font-medium text-gray-700">{hotel_name}</span> today.
                </p>
            </div>

            {/* 5 KPI Cards Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* 1. Available Rooms */}
                <div
                    onClick={() => navigate('/hotel/rooms')}
                    className="bg-[#fdfbf9] rounded-xl border border-[#e6dcd8] p-5 shadow-xs hover:border-[#5a1c1d]/40 transition cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-2 mb-4">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 leading-snug">
                            Available Rooms
                        </p>
                        <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                        </svg>
                    </div>
                    <p className="text-3xl font-bold text-[#5a1c1d]">
                        {loading ? '...' : kpis.available_rooms}
                    </p>
                </div>

                {/* 2. Today's Check-Ins */}
                <div
                    onClick={() => navigate('/hotel/bookings')}
                    className="bg-[#fdfbf9] rounded-xl border border-[#e6dcd8] p-5 shadow-xs hover:border-[#5a1c1d]/40 transition cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-2 mb-4">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 leading-snug">
                            Today&apos;s Check-Ins
                        </p>
                        <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                        </svg>
                    </div>
                    <p className="text-3xl font-bold text-[#14171a]">
                        {loading ? '...' : kpis.todays_checkins}
                    </p>
                </div>

                {/* 3. Today's Check-Outs */}
                <div
                    onClick={() => navigate('/hotel/bookings')}
                    className="bg-[#fdfbf9] rounded-xl border border-[#e6dcd8] p-5 shadow-xs hover:border-[#5a1c1d]/40 transition cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-2 mb-4">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 leading-snug">
                            Today&apos;s Check-Outs
                        </p>
                        <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </div>
                    <p className="text-3xl font-bold text-[#14171a]">
                        {loading ? '...' : kpis.todays_checkouts}
                    </p>
                </div>

                {/* 4. Active Bookings */}
                <div
                    onClick={() => navigate('/hotel/bookings')}
                    className="bg-[#fdfbf9] rounded-xl border border-[#e6dcd8] p-5 shadow-xs hover:border-[#5a1c1d]/40 transition cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-2 mb-4">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 leading-snug">
                            Active Bookings
                        </p>
                        <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <p className="text-3xl font-bold text-[#14171a]">
                        {loading ? '...' : kpis.active_bookings}
                    </p>
                </div>

                {/* 5. Blocked Rooms (Alert Card) */}
                <div
                    onClick={() => navigate('/hotel/inventory')}
                    className="bg-[#fdf0ef] rounded-xl border border-[#f5c6c6] p-5 shadow-xs hover:border-[#b91c1c]/50 transition cursor-pointer"
                >
                    <div className="flex items-start justify-between gap-2 mb-4">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-[#b91c1c] leading-snug">
                            Blocked Rooms
                        </p>
                        <svg className="w-4 h-4 text-[#b91c1c] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                        </svg>
                    </div>
                    <p className="text-3xl font-bold text-[#b91c1c]">
                        {loading ? '...' : kpis.blocked_rooms}
                    </p>
                </div>
            </div>
        </main>
    );
};

export default HotelDashboard;