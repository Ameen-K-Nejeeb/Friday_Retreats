import React from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';

const HotelDashboard = () => {
    const navigate = useNavigate();
    const { dashboardData, loading } = useOutletContext() || {};

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 17) return 'Good Afternoon';
        return 'Good Evening';
    };

    const kpis = dashboardData?.kpis || {
        available_rooms: 0,
        todays_checkins: 0,
        todays_checkouts: 0,
        active_bookings: 0,
        blocked_rooms: 0,
    };

    const breakdown = dashboardData?.booking_breakdown || {
        FR_ONLINE: 0,
        WALK_IN: 0,
        PHONE: 0,
        OTHER: 0,
    };
    const totalBreakdown =
        (breakdown.FR_ONLINE || 0) +
            (breakdown.WALK_IN || 0) +
            (breakdown.PHONE || 0) +
            (breakdown.OTHER || 0) || 1;

    const upcomingAvailability = dashboardData?.upcoming_availability || [];
    const upcomingCheckins = dashboardData?.upcoming_checkins || [];
    const upcomingCheckouts = dashboardData?.upcoming_checkouts || [];
    const alerts = dashboardData?.alerts || [];

    if (loading && !dashboardData?.hotel_name) {
        return <div className="p-8 text-[13px] text-gray-500">Loading property dashboard...</div>;
    }

    return (
        <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Greeting Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                        {getGreeting()}, {dashboardData?.manager_name || 'Manager'}
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Here is what is happening at{' '}
                        <span className="font-semibold text-gray-700">
                            {dashboardData?.hotel_name || 'your assigned property'}
                        </span>{' '}
                        today.
                    </p>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => navigate('/hotel/bookings/new')}
                        className="px-4 py-2 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[12px] font-semibold rounded-xl shadow-xs transition cursor-pointer"
                    >
                        + New Booking
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/hotel/availability')}
                        className="px-3.5 py-2 bg-white hover:bg-[#f7f2ef] text-[#5a1c1d] border border-[#e6dcd8] text-[12px] font-semibold rounded-xl transition cursor-pointer"
                    >
                        Manage Availability
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/hotel/rooms')}
                        className="px-3.5 py-2 bg-white hover:bg-[#f7f2ef] text-gray-700 border border-[#e6dcd8] text-[12px] font-semibold rounded-xl transition cursor-pointer"
                    >
                        View All Rooms
                    </button>
                </div>
            </div>

            {/* 5 KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Available Rooms
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1.5">
                        {kpis.available_rooms}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">Open for check-in today</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Today&apos;s Check-ins
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1.5">
                        {kpis.todays_checkins}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">Arriving guests</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Today&apos;s Check-outs
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1.5">
                        {kpis.todays_checkouts}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">Departing guests</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Active Bookings
                    </p>
                    <p className="text-2xl font-bold text-[#5a1c1d] mt-1.5">
                        {kpis.active_bookings}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">Confirmed &amp; in-house</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Blocked Rooms
                    </p>
                    <p className="text-2xl font-bold text-amber-700 mt-1.5">
                        {kpis.blocked_rooms}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1">Maintenance / holds</p>
                </div>
            </div>

            {/* Alerts Banner */}
            {alerts.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {alerts.map((alert, idx) => (
                        <div
                            key={idx}
                            className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                                alert.type === 'LOW_AVAILABILITY'
                                    ? 'bg-red-50 border-red-200 text-red-900'
                                    : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                        >
                            <div>
                                <p className="text-[13px] font-bold">{alert.title}</p>
                                <p className="text-[12px] opacity-85 mt-0.5">{alert.subtitle}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => navigate('/hotel/availability')}
                                className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                            >
                                Inspect
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Booking Breakdown + 7-Day Upcoming Availability */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Booking Breakdown */}
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                        <h2 className="text-[14px] font-bold text-[#4a1516]">
                            Booking Breakdown
                        </h2>
                        <p className="text-[12px] text-gray-500 mt-0.5">
                            Active reservations by booking channel
                        </p>

                        <div className="mt-5 space-y-4">
                            {[
                                { label: 'FR Bookings', count: breakdown.FR_ONLINE || 0, color: 'bg-[#5a1c1d]' },
                                { label: 'Walk-in', count: breakdown.WALK_IN || 0, color: 'bg-emerald-600' },
                                { label: 'Phone', count: breakdown.PHONE || 0, color: 'bg-amber-500' },
                                { label: 'Other', count: breakdown.OTHER || 0, color: 'bg-slate-500' },
                            ].map((item) => {
                                const pct = Math.round((item.count / totalBreakdown) * 100);
                                return (
                                    <div key={item.label}>
                                        <div className="flex items-center justify-between text-[12px] font-semibold mb-1">
                                            <span className="text-gray-700">{item.label}</span>
                                            <span className="text-gray-900">{item.count}</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-[#f3ece8] overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${item.color}`}
                                                style={{ width: `${item.count > 0 ? Math.max(pct, 6) : 0}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate('/hotel/bookings')}
                        className="mt-6 w-full py-2 rounded-xl bg-[#f7f2ef] hover:bg-[#eee5e0] text-[#5a1c1d] text-[12px] font-semibold transition cursor-pointer"
                    >
                        View Today&apos;s Bookings
                    </button>
                </div>

                {/* Upcoming Availability (Next 7 Days) */}
                <div className="lg:col-span-2 bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h2 className="text-[14px] font-bold text-[#4a1516]">
                                Upcoming Availability (Next 7 Days)
                            </h2>
                            <p className="text-[12px] text-gray-500">
                                Daily occupancy and open inventory across all active room types
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate('/hotel/availability')}
                            className="text-[12px] font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                        >
                            View Room Matrix →
                        </button>
                    </div>

                    {upcomingAvailability.length === 0 ? (
                        <p className="text-[12px] text-gray-400 py-8 text-center">
                            Add room types under Rooms to see 7-day availability metrics.
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
                            {upcomingAvailability.map((day) => {
                                const dt = new Date(`${day.date}T00:00:00`);
                                const label = dt.toLocaleDateString('en-US', {
                                    weekday: 'short',
                                    day: 'numeric',
                                });
                                return (
                                    <div
                                        key={day.date}
                                        onClick={() => navigate('/hotel/availability')}
                                        className="p-3 rounded-xl border border-[#ece3df] bg-[#faf7f5] hover:border-[#5a1c1d] transition cursor-pointer text-center"
                                    >
                                        <p className="text-[11px] font-bold text-gray-500 uppercase">
                                            {label}
                                        </p>
                                        <p className="text-base font-bold text-gray-900 mt-1">
                                            {day.available}/{day.total}
                                        </p>
                                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#f4e6e6] text-[#5a1c1d]">
                                            {day.occupancy_pct}% Occ.
                                        </span>
                                        <p className="text-[10px] text-gray-500 mt-1.5">
                                            Bkd: {day.booked} • Blk: {day.blocked}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Upcoming Check-ins & Check-outs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <h3 className="text-[14px] font-bold text-[#4a1516] mb-3">
                        Upcoming Check-ins
                    </h3>
                    {upcomingCheckins.length === 0 ? (
                        <p className="text-[12px] text-gray-400 py-4">No upcoming check-ins scheduled.</p>
                    ) : (
                        <div className="divide-y divide-[#f0e8e4]">
                            {upcomingCheckins.map((item) => (
                                <div key={item.id} className="py-2.5 flex items-center justify-between">
                                    <div>
                                        <p className="text-[13px] font-bold text-gray-900">
                                            {item.guest_name}{' '}
                                            <span className="text-[11px] font-semibold text-[#5a1c1d]">
                                                ({item.booking_code})
                                            </span>
                                        </p>
                                        <p className="text-[11px] text-gray-500">
                                            {item.room_type} • {item.num_rooms} room(s) • {item.source}
                                        </p>
                                    </div>
                                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#f7f2ef] text-gray-700">
                                        {item.date}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <h3 className="text-[14px] font-bold text-[#4a1516] mb-3">
                        Upcoming Check-outs
                    </h3>
                    {upcomingCheckouts.length === 0 ? (
                        <p className="text-[12px] text-gray-400 py-4">No upcoming check-outs scheduled.</p>
                    ) : (
                        <div className="divide-y divide-[#f0e8e4]">
                            {upcomingCheckouts.map((item) => (
                                <div key={item.id} className="py-2.5 flex items-center justify-between">
                                    <div>
                                        <p className="text-[13px] font-bold text-gray-900">
                                            {item.guest_name}{' '}
                                            <span className="text-[11px] font-semibold text-[#5a1c1d]">
                                                ({item.booking_code})
                                            </span>
                                        </p>
                                        <p className="text-[11px] text-gray-500">
                                            {item.room_type} • {item.num_rooms} room(s) • {item.source}
                                        </p>
                                    </div>
                                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#f7f2ef] text-gray-700">
                                        {item.date}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HotelDashboard;