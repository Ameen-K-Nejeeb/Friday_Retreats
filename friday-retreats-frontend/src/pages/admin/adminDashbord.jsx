import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const PERIOD_OPTIONS = [
    { value: 'this_month', label: 'This Month' },
    { value: 'last_30_days', label: 'Last 30 Days' },
    { value: 'this_quarter', label: 'This Quarter' },
    { value: 'this_year', label: 'This Year' },
];

const AdminDashboard = () => {
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);

    const [period, setPeriod] = useState('this_month');
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        kpis: {
            total_revenue: 0,
            revenue_growth_pct: 12.5,
            total_bookings: 0,
            bookings_growth_pct: 8.2,
            active_members: 0,
            members_growth_pct: 4.1,
            fr_coins_issued: 0,
            coins_growth_pct: 0.0,
        },
        revenue_growth: [
            { month: 'Jun', value: 42000 },
            { month: 'Jul', value: 64000 },
            { month: 'Aug', value: 51000 },
            { month: 'Sep', value: 82000 },
            { month: 'Oct', value: 71000 },
            { month: 'Nov', value: 98000 },
        ],
        booking_status: {
            confirmed: 68,
            pending: 22,
            cancelled: 10,
        },
        recent_activity: [],
    });

    useEffect(() => {
        const fetchOverview = async () => {
            setLoading(true);
            try {
                const res = await axios.get(
                    `http://127.0.0.1:8000/api/accounts/admin/dashboard/overview/?period=${period}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setData(res.data);
            } catch (err) {
                console.error('Failed to load dashboard overview:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchOverview();
    }, [period, token]);

    const formatCompactNumber = (num) => {
        if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
        if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
        return num.toLocaleString();
    };

    const formatCurrency = (num) => {
        if (num >= 1_000_000) return `₹${(num / 1_000_000).toFixed(1)}M`;
        if (num >= 1_000) return `₹${(num / 1_000).toFixed(1)}K`;
        return `₹${num.toLocaleString()}`;
    };

    const formatRelativeTime = (dateStr) => {
        if (!dateStr) return 'Just now';
        const diffMs = Date.now() - new Date(dateStr).getTime();
        const diffMins = Math.floor(diffMs / 60000);
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    };

    const renderTrendBadge = (pct) => {
        if (pct > 0) {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#fdeae8] text-[#9e2a2b]">
                    <span>&#8599;</span>
                    <span>+{pct.toFixed(1)}%</span>
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#efeae8] text-gray-600">
                <span>&rarr;</span>
                <span>{pct.toFixed(1)}%</span>
            </span>
        );
    };

    // Bar Chart Scaling
    const maxRevenue = Math.max(...data.revenue_growth.map((d) => d.value), 1);

    // SVG Donut Chart Math (r = 42, circumference ≈ 263.89)
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const { confirmed, pending, cancelled } = data.booking_status;
    const confirmedDash = (confirmed / 100) * circumference;
    const pendingDash = (pending / 100) * circumference;
    const cancelledDash = (cancelled / 100) * circumference;

    return (
        <div className="flex-1 flex flex-col bg-[#faf7f5] min-h-screen">
            <main className="p-8 max-w-6xl w-full mx-auto">
                {/* Top Header Row */}
                <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-[#14171a] tracking-tight">
                            Overview
                        </h1>
                        <p className="text-[13px] text-gray-500 mt-1">
                            Enterprise Performance Dashboard
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Notification Bell Button */}
                        <button
                            type="button"
                            title="Notifications"
                            className="w-10 h-10 rounded-full bg-[#fdfbf9] border border-[#e6dcd8] flex items-center justify-center text-gray-700 hover:bg-white transition cursor-pointer"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.8"
                                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                                />
                            </svg>
                        </button>

                        {/* Period Filter Dropdown */}
                        <div className="relative">
                            <svg
                                className="w-4 h-4 text-gray-600 absolute left-3.5 top-3 pointer-events-none"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="1.8"
                                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                            </svg>
                            <select
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                className="appearance-none pl-9 pr-9 py-2.5 text-[12px] font-semibold text-gray-800 bg-[#f3edea] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d] cursor-pointer"
                            >
                                {PERIOD_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            <svg
                                className="w-3.5 h-3.5 text-gray-600 absolute right-3 top-3.5 pointer-events-none"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* Top 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                    {/* 1. Total Revenue */}
                    <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-5">
                            <div className="w-10 h-10 rounded-xl bg-[#0a363c] text-white flex items-center justify-center">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                                    />
                                </svg>
                            </div>
                            {renderTrendBadge(data.kpis.revenue_growth_pct)}
                        </div>
                        <p className="text-[12px] text-gray-500 font-medium mb-1">Total Revenue</p>
                        <p className="text-2xl font-bold text-[#14171a] tracking-tight">
                            {loading ? '...' : formatCurrency(data.kpis.total_revenue)}
                        </p>
                    </div>

                    {/* 2. Total Bookings */}
                    <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-5">
                            <div className="w-10 h-10 rounded-xl bg-[#5a1c1d] text-white flex items-center justify-center">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                </svg>
                            </div>
                            {renderTrendBadge(data.kpis.bookings_growth_pct)}
                        </div>
                        <p className="text-[12px] text-gray-500 font-medium mb-1">Total Bookings</p>
                        <p className="text-2xl font-bold text-[#14171a] tracking-tight">
                            {loading ? '...' : data.kpis.total_bookings.toLocaleString()}
                        </p>
                    </div>

                    {/* 3. Active Members */}
                    <div
                        onClick={() => navigate('/admin/users')}
                        className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-5 shadow-xs hover:border-[#5a1c1d]/40 transition cursor-pointer"
                    >
                        <div className="flex items-center justify-between mb-5">
                            <div className="w-10 h-10 rounded-xl bg-[#e5e7eb] text-gray-700 flex items-center justify-center">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                </svg>
                            </div>
                            {renderTrendBadge(data.kpis.members_growth_pct)}
                        </div>
                        <p className="text-[12px] text-gray-500 font-medium mb-1">Active Members</p>
                        <p className="text-2xl font-bold text-[#14171a] tracking-tight">
                            {loading ? '...' : formatCompactNumber(data.kpis.active_members)}
                        </p>
                    </div>

                    {/* 4. FR Coins Issued */}
                    <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-5 shadow-xs">
                        <div className="flex items-center justify-between mb-5">
                            <div className="w-10 h-10 rounded-xl bg-[#f47c75] text-[#4a1516] flex items-center justify-center">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="1.8"
                                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                </svg>
                            </div>
                            {renderTrendBadge(data.kpis.coins_growth_pct)}
                        </div>
                        <p className="text-[12px] text-gray-500 font-medium mb-1">FR Coins Issued</p>
                        <p className="text-2xl font-bold text-[#14171a] tracking-tight">
                            {loading ? '...' : formatCompactNumber(data.kpis.fr_coins_issued)}
                        </p>
                    </div>
                </div>

                {/* Middle Row: Revenue Growth + Booking Status */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
                    {/* Revenue Growth Card */}
                    <div className="lg:col-span-7 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-[#14171a]">Revenue Growth</h2>
                            <button
                                type="button"
                                className="text-gray-400 hover:text-gray-700 px-1.5 cursor-pointer"
                            >
                                &#8942;
                            </button>
                        </div>

                        {/* Bar Chart Container */}
                        <div className="bg-[#f4efec] border border-dashed border-[#dfd5d0] rounded-xl p-5 pt-8">
                            <div className="h-44 flex items-end justify-between gap-3 sm:gap-5 px-2">
                                {data.revenue_growth.map((item, idx) => {
                                    const heightPct = Math.max(
                                        15,
                                        Math.round((item.value / maxRevenue) * 100)
                                    );
                                    const isLatest = idx === data.revenue_growth.length - 1;

                                    return (
                                        <div
                                            key={item.month}
                                            className="flex-1 h-full flex flex-col items-center justify-end group"
                                        >
                                            <span className="text-[10px] font-semibold text-gray-600 opacity-0 group-hover:opacity-100 transition mb-1.5">
                                                ₹{(item.value / 1000).toFixed(0)}k
                                            </span>
                                            <div
                                                style={{ height: `${heightPct}%` }}
                                                className={`w-full rounded-t-md transition-all duration-300 ${
                                                    isLatest
                                                        ? 'bg-[#b59c9c] group-hover:bg-[#5a1c1d]'
                                                        : 'bg-[#aeb5b8] group-hover:bg-[#8c9599]'
                                                }`}
                                            />
                                            <span className="text-[11px] font-medium text-gray-500 mt-2">
                                                {item.month}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Booking Status Card */}
                    <div className="lg:col-span-5 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs flex flex-col justify-between">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-[#14171a]">Booking Status</h2>
                            <button
                                type="button"
                                className="text-gray-400 hover:text-gray-700 px-1.5 cursor-pointer"
                            >
                                &#8942;
                            </button>
                        </div>

                        <div className="flex-1 flex flex-wrap items-center justify-center sm:justify-between gap-6 py-4 px-2">
                            {/* SVG Donut Chart */}
                            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 110 110">
                                    {/* Background Track */}
                                    <circle
                                        cx="55"
                                        cy="55"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#e8e6e5"
                                        strokeWidth="14"
                                    />
                                    {/* Cancelled Segment */}
                                    <circle
                                        cx="55"
                                        cy="55"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#e5e7eb"
                                        strokeWidth="14"
                                        strokeDasharray={`${cancelledDash} ${circumference}`}
                                        strokeDashoffset={-(confirmedDash + pendingDash)}
                                    />
                                    {/* Pending Segment */}
                                    <circle
                                        cx="55"
                                        cy="55"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#083037"
                                        strokeWidth="14"
                                        strokeDasharray={`${pendingDash} ${circumference}`}
                                        strokeDashoffset={-confirmedDash}
                                    />
                                    {/* Confirmed Segment */}
                                    <circle
                                        cx="55"
                                        cy="55"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#521415"
                                        strokeWidth="14"
                                        strokeDasharray={`${confirmedDash} ${circumference}`}
                                        strokeDashoffset={0}
                                    />
                                </svg>
                                <span className="absolute text-xl font-bold text-[#14171a]">
                                    {confirmed}%
                                </span>
                            </div>

                            {/* Legend */}
                            <ul className="space-y-3 text-[13px] text-gray-700">
                                <li className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#521415]" />
                                    <span>Confirmed ({confirmed}%)</span>
                                </li>
                                <li className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#083037]" />
                                    <span>Pending ({pending}%)</span>
                                </li>
                                <li className="flex items-center gap-2.5">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb]" />
                                    <span>Cancelled ({cancelled}%)</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom Row: Recent Activity */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] shadow-xs overflow-hidden">
                    <div className="px-6 py-5 border-b border-[#ece3df] flex items-center justify-between">
                        <h2 className="text-lg font-bold text-[#14171a]">Recent Activity</h2>
                        <button
                            type="button"
                            onClick={() => navigate('/admin/users')}
                            className="text-[12px] font-bold text-[#5a1c1d] hover:underline cursor-pointer"
                        >
                            View All
                        </button>
                    </div>

                    {data.recent_activity.length === 0 ? (
                        <div className="p-8 text-center text-[13px] text-gray-400">
                            No recent platform activity recorded yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-[#ece3df]">
                            {data.recent_activity.map((item) => {
                                const isMember = item.type === 'MEMBER';
                                const isCancel = item.type === 'CANCELLED';

                                return (
                                    <div
                                        key={item.id}
                                        className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#f7f2ef]/60 transition"
                                    >
                                        <div className="flex items-center gap-4 min-w-0">
                                            {/* Circular Status Icon */}
                                            <div
                                                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                                                    isCancel
                                                        ? 'bg-[#fde2e1] text-[#b91c1c]'
                                                        : isMember
                                                        ? 'bg-[#f47c75] text-[#4a1516]'
                                                        : 'bg-[#0a363c] text-white'
                                                }`}
                                            >
                                                {isMember ? (
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth="2"
                                                            d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                                                        />
                                                    </svg>
                                                ) : (
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth="2"
                                                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                                        />
                                                    </svg>
                                                )}
                                            </div>

                                            <div className="min-w-0">
                                                <p className="text-[13px] font-bold text-[#14171a] truncate">
                                                    {item.title}
                                                </p>
                                                <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                        </div>

                                        <span className="text-[11px] font-medium text-gray-500 shrink-0">
                                            {formatRelativeTime(item.timestamp)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;