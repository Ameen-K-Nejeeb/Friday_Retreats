import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const StaffDashboard = () => {
    const navigate = useNavigate();
    const { token, email } = useSelector((state) => state.auth);

    const [period, setPeriod] = useState('this_week');
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        staff_name: '',
        kpis: {
            total_bookings: 0,
            bookings_growth_pct: 12,
            pending_bookings: 0,
            confirmed_bookings: 0,
            revenue: 0,
            revenue_growth_pct: 5,
            pending_payments: 0,
            refund_requests: 0,
        },
        booking_overview: [
            { day: 'Mon', count: 14 },
            { day: 'Tue', count: 22 },
            { day: 'Wed', count: 31 },
            { day: 'Thu', count: 18 },
            { day: 'Fri', count: 26 },
            { day: 'Sat', count: 11 },
            { day: 'Sun', count: 7 },
        ],
        booking_status: {
            total: 0,
            confirmed_pct: 75,
            pending_pct: 15,
            cancelled_pct: 10,
        },
        recent_bookings: [],
    });

    useEffect(() => {
        const fetchStaffOverview = async () => {
            setLoading(true);
            try {
                const res = await axios.get(
                    `http://127.0.0.1:8000/api/accounts/staff/dashboard/overview/?period=${period}`,
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                setData((prev) => ({ ...prev, ...res.data }));
            } catch (err) {
                console.error('Failed to fetch staff dashboard:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchStaffOverview();
    }, [period, token]);

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    const formatCompact = (num) => {
        if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
        if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
        return num.toLocaleString();
    };

    const formatCurrency = (num) => {
        if (num >= 1_000_000) return `₹${(num / 1_000_000).toFixed(1)}M`;
        if (num >= 1_000) return `₹${(num / 1_000).toFixed(0)}K`;
        return `₹${num.toLocaleString()}`;
    };

    const fallbackName = email ? email.split('@')[0] : 'Staff';
    const displayName = data.staff_name || fallbackName;

    // Bar Chart calculations
    const maxCount = Math.max(...data.booking_overview.map((d) => d.count), 1);

    // SVG Donut Chart calculations (r = 44, circumference ≈ 276.46)
    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const { confirmed_pct, pending_pct, cancelled_pct, total } = data.booking_status;
    const confirmedDash = (confirmed_pct / 100) * circumference;
    const pendingDash = (pending_pct / 100) * circumference;
    const cancelledDash = (cancelled_pct / 100) * circumference;

    return (
        <main className="p-8 max-w-6xl w-full mx-auto">
            {/* Greeting Header */}
            <div className="mb-7">
                <h1 className="text-3xl font-bold text-[#4a1516] tracking-tight capitalize">
                    {getGreeting()}, {displayName}
                </h1>
                <p className="text-[13px] text-gray-500 mt-1">
                    Here is the overview for today&apos;s operations.
                </p>
            </div>

            {/* 6 KPI Cards Row */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                {/* 1. Total Bookings */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Total Bookings
                    </p>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-gray-900">
                            {loading ? '...' : data.kpis.total_bookings.toLocaleString()}
                        </span>
                        <span className="text-[10px] font-bold text-[#d96b64]">
                            &uarr;{data.kpis.bookings_growth_pct}%
                        </span>
                    </div>
                </div>

                {/* 2. Pending */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Pending
                    </p>
                    <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-gray-900">
                            {loading ? '...' : data.kpis.pending_bookings}
                        </span>
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                </div>

                {/* 3. Confirmed */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Confirmed
                    </p>
                    <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-gray-900">
                            {loading ? '...' : data.kpis.confirmed_bookings}
                        </span>
                        <svg className="w-4 h-4 text-[#5a1c1d]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                </div>

                {/* 4. Revenue */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Revenue
                    </p>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-bold text-gray-900">
                            {loading ? '...' : formatCurrency(data.kpis.revenue)}
                        </span>
                        <span className="text-[10px] font-bold text-[#d96b64]">
                            &uarr;{data.kpis.revenue_growth_pct}%
                        </span>
                    </div>
                </div>

                {/* 5. Pending Payments */}
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Pending Payments
                    </p>
                    <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-gray-900">
                            {loading ? '...' : data.kpis.pending_payments}
                        </span>
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                    </div>
                </div>

                {/* 6. Refund Requests */}
                <div
                    onClick={() => navigate('/staff/finance')}
                    className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-4 shadow-xs hover:border-[#b91c1c]/40 transition cursor-pointer"
                >
                    <p className="text-[10px] font-bold tracking-wider uppercase text-gray-500 mb-3">
                        Refund Requests
                    </p>
                    <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-[#b91c1c]">
                            {loading ? '...' : data.kpis.refund_requests}
                        </span>
                        <svg className="w-4 h-4 text-[#b91c1c]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Middle Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
                {/* Booking Overview Bar Chart */}
                <div className="lg:col-span-8 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-base font-bold text-gray-900">Booking Overview</h2>
                        <select
                            value={period}
                            onChange={(e) => setPeriod(e.target.value)}
                            className="px-3 py-1.5 text-[11px] font-semibold text-gray-700 bg-[#f6f1ee] border border-[#e6dcd8] rounded-lg focus:outline-none focus:border-[#5a1c1d] cursor-pointer"
                        >
                            <option value="this_week">This Week</option>
                            <option value="last_week">Last Week</option>
                            <option value="this_month">This Month</option>
                        </select>
                    </div>

                    <div className="h-52 flex items-end justify-between gap-3 sm:gap-5 px-2 pt-4">
                        {data.booking_overview.map((item) => {
                            const heightPct = Math.max(15, Math.round((item.count / maxCount) * 100));
                            const isPeak = item.count === maxCount;

                            return (
                                <div
                                    key={item.day}
                                    className="flex-1 h-full flex flex-col items-center justify-end group"
                                >
                                    <span className="text-[10px] font-semibold text-gray-600 opacity-0 group-hover:opacity-100 transition mb-1.5">
                                        {item.count}
                                    </span>
                                    <div
                                        style={{ height: `${heightPct}%` }}
                                        className={`w-full rounded-t-md transition-all duration-300 ${
                                            isPeak
                                                ? 'bg-[#6b3030]'
                                                : 'bg-[#cbbcbc] group-hover:bg-[#a69292]'
                                        }`}
                                    />
                                    <span className="text-[11px] font-medium text-gray-500 mt-2.5">
                                        {item.day}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Booking Status Donut Chart */}
                <div className="lg:col-span-4 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs flex flex-col justify-between">
                    <h2 className="text-base font-bold text-gray-900 mb-4">Booking Status</h2>

                    <div className="flex flex-col items-center justify-center my-2">
                        <div className="relative w-36 h-36 flex items-center justify-center">
                            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 110 110">
                                <circle
                                    cx="55"
                                    cy="55"
                                    r={radius}
                                    fill="transparent"
                                    stroke="#ede7e4"
                                    strokeWidth="12"
                                />
                                {/* Cancelled */}
                                <circle
                                    cx="55"
                                    cy="55"
                                    r={radius}
                                    fill="transparent"
                                    stroke="#8c7a7a"
                                    strokeWidth="12"
                                    strokeDasharray={`${cancelledDash} ${circumference}`}
                                    strokeDashoffset={-(confirmedDash + pendingDash)}
                                />
                                {/* Pending */}
                                <circle
                                    cx="55"
                                    cy="55"
                                    r={radius}
                                    fill="transparent"
                                    stroke="#f47c75"
                                    strokeWidth="12"
                                    strokeDasharray={`${pendingDash} ${circumference}`}
                                    strokeDashoffset={-confirmedDash}
                                />
                                {/* Confirmed */}
                                <circle
                                    cx="55"
                                    cy="55"
                                    r={radius}
                                    fill="transparent"
                                    stroke="#3d0c0d"
                                    strokeWidth="12"
                                    strokeDasharray={`${confirmedDash} ${circumference}`}
                                    strokeDashoffset={0}
                                />
                            </svg>

                            <div className="absolute text-center">
                                <p className="text-xl font-bold text-gray-900 leading-none">
                                    {formatCompact(total)}
                                </p>
                                <p className="text-[9px] font-bold tracking-wider uppercase text-gray-400 mt-1">
                                    Total
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="space-y-2.5 pt-3 text-[12px]">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-gray-600">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#3d0c0d]" />
                                Confirmed
                            </span>
                            <span className="font-bold text-gray-900">{confirmed_pct}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-gray-600">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#f47c75]" />
                                Pending
                            </span>
                            <span className="font-bold text-gray-900">{pending_pct}%</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-gray-600">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#8c7a7a]" />
                                Cancelled
                            </span>
                            <span className="font-bold text-gray-900">{cancelled_pct}%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Bookings Table */}
            <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] shadow-xs overflow-hidden">
                <div className="px-6 py-5 border-b border-[#ece3df] flex items-center justify-between">
                    <h2 className="text-base font-bold text-gray-900">Recent Bookings</h2>
                    <button
                        type="button"
                        onClick={() => navigate('/staff/bookings')}
                        className="text-[12px] font-bold text-[#5a1c1d] hover:underline cursor-pointer"
                    >
                        View All
                    </button>
                </div>

                {data.recent_bookings.length === 0 ? (
                    <div className="p-10 text-center text-[13px] text-gray-400">
                        No bookings recorded yet. Once customers or staff create bookings, they will appear here for status updates and payment verification.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[#ece3df] text-[10px] font-bold tracking-wider uppercase text-gray-400">
                                    <th className="py-3.5 px-6">ID</th>
                                    <th className="py-3.5 px-4">Customer</th>
                                    <th className="py-3.5 px-4">Type</th>
                                    <th className="py-3.5 px-4">Product</th>
                                    <th className="py-3.5 px-4">Date</th>
                                    <th className="py-3.5 px-4">Amount</th>
                                    <th className="py-3.5 px-4">Payment</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-6 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#ece3df] text-[12px]">
                                {data.recent_bookings.map((bk) => (
                                    <tr key={bk.id} className="hover:bg-[#f7f2ef]/60 transition">
                                        <td className="py-4 px-6 font-medium text-gray-500">
                                            #BK-{bk.id}
                                        </td>
                                        <td className="py-4 px-4 font-bold text-gray-900">
                                            {bk.customer_name}
                                        </td>
                                        <td className="py-4 px-4 text-gray-600">{bk.type}</td>
                                        <td className="py-4 px-4 text-gray-700">{bk.product}</td>
                                        <td className="py-4 px-4 text-gray-500">{bk.date}</td>
                                        <td className="py-4 px-4 font-semibold text-gray-900">
                                            ₹{Number(bk.amount).toLocaleString()}
                                        </td>
                                        <td className="py-4 px-4">
                                            <span
                                                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full ${
                                                    bk.payment_status === 'Paid'
                                                        ? 'bg-gray-200/80 text-gray-700'
                                                        : bk.payment_status === 'Pending'
                                                        ? 'bg-[#fde2e1] text-[#b91c1c]'
                                                        : 'bg-gray-100 text-gray-500'
                                                }`}
                                            >
                                                {bk.payment_status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-4">
                                            <span
                                                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full ${
                                                    bk.status === 'Confirmed'
                                                        ? 'bg-[#f4e6e6] text-[#5a1c1d]'
                                                        : bk.status === 'Pending'
                                                        ? 'bg-amber-100 text-amber-800'
                                                        : 'bg-gray-200 text-gray-600'
                                                }`}
                                            >
                                                {bk.status}
                                            </span>
                                        </td>
                                        <td className="py-4 px-6 text-right">
                                            <button
                                                type="button"
                                                onClick={() => navigate('/staff/bookings')}
                                                className="text-gray-400 hover:text-gray-800 px-2 cursor-pointer"
                                            >
                                                &#8942;
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </main>
    );
};

export default StaffDashboard;