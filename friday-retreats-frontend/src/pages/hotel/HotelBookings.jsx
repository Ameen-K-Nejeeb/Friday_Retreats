import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate, useOutletContext } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000/api/bookings/hotel';

const HotelBookings = () => {
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sourceTab, setSourceTab] = useState('ALL'); // ALL | FR_ONLINE | EXTERNAL
    const [statusFilter, setStatusFilter] = useState('');
    const [search, setSearch] = useState('');
    const [toastMsg, setToastMsg] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const fetchBookings = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const params = {};
            if (sourceTab !== 'ALL') params.source = sourceTab;
            if (statusFilter) params.status = statusFilter;
            if (search.trim()) params.search = search.trim();

            const res = await axios.get(`${API_BASE}/`, {
                headers: { Authorization: `Bearer ${token}` },
                params,
            });
            setBookings(res.data || []);
        } catch (err) {
            console.error('Failed to fetch hotel bookings:', err);
        } finally {
            setLoading(false);
        }
    }, [token, sourceTab, statusFilter, search]);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    const handleStatusChange = async (bookingId, newStatus) => {
        if (
            newStatus === 'CANCELLED' &&
            !window.confirm('Cancel this booking and release its rooms back into inventory?')
        ) {
            return;
        }
        try {
            await axios.patch(
                `${API_BASE}/${bookingId}/status/`,
                { status: newStatus },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            showToast(`Booking marked as ${newStatus.replace('_', ' ')}.`);
            fetchBookings();
            if (refreshDashboard) refreshDashboard();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update booking status.');
        }
    };

    const statusBadge = (st) => {
        switch (st) {
            case 'CONFIRMED':
                return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            case 'CHECKED_IN':
                return 'bg-blue-50 text-blue-700 border-blue-200';
            case 'CHECKED_OUT':
                return 'bg-gray-100 text-gray-700 border-gray-200';
            case 'CANCELLED':
                return 'bg-red-50 text-red-700 border-red-200';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
            {toastMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium">
                    {toastMsg}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                        Bookings &amp; Front Desk Reservations
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Manage Friday Retreats online bookings alongside walk-in and phone reservations.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate('/hotel/bookings/new')}
                    className="px-4 py-2.5 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold rounded-xl shadow-xs transition cursor-pointer self-start"
                >
                    + Add External Booking
                </button>
            </div>

            {/* Tabs & Search */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'ALL', label: 'All Bookings' },
                        { key: 'FR_ONLINE', label: 'Friday Retreats' },
                        { key: 'EXTERNAL', label: 'External Bookings' },
                    ].map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setSourceTab(t.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                                sourceTab === t.key
                                    ? 'bg-[#5a1c1d] text-white'
                                    : 'bg-[#f7f2ef] text-gray-600 hover:bg-[#eee5e0]'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <input
                        type="text"
                        placeholder="Search bookings, guests..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="px-3.5 py-1.5 text-[12px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                    />
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-xl"
                    >
                        <option value="">All Statuses</option>
                        <option value="CONFIRMED">Confirmed</option>
                        <option value="CHECKED_IN">Checked In</option>
                        <option value="CHECKED_OUT">Checked Out</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl overflow-x-auto">
                {loading ? (
                    <div className="p-10 text-center text-[13px] text-gray-500">
                        Loading reservations...
                    </div>
                ) : bookings.length === 0 ? (
                    <div className="p-12 text-center">
                        <h3 className="text-base font-bold text-gray-900">No bookings recorded yet</h3>
                        <p className="text-[13px] text-gray-500 mt-1">
                            Click &ldquo;+ Add External Booking&rdquo; to log a walk-in or phone reservation.
                        </p>
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#f7f2ef] border-b border-[#e8ded9] text-[11px] font-bold uppercase text-gray-500">
                                <th className="py-3 px-4">Booking ID</th>
                                <th className="py-3 px-4">Guest</th>
                                <th className="py-3 px-4">Room Category</th>
                                <th className="py-3 px-4">Stay Dates</th>
                                <th className="py-3 px-4">Channel</th>
                                <th className="py-3 px-4">Total</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0e8e4] text-[13px]">
                            {bookings.map((b) => (
                                <tr key={b.id} className="hover:bg-[#fdfbf9]">
                                    <td className="py-3.5 px-4 font-bold text-[#5a1c1d]">
                                        {b.booking_code}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <p className="font-semibold text-gray-900">{b.guest_name}</p>
                                        <p className="text-[11px] text-gray-500">
                                            {b.guest_phone || b.guest_email || `${b.total_guests} Guests`}
                                        </p>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <p className="font-medium text-gray-900">{b.room_type_name}</p>
                                        <p className="text-[11px] text-gray-500">
                                            {b.num_rooms} Room(s) • {b.total_guests} Guests
                                        </p>
                                    </td>
                                    <td className="py-3.5 px-4 text-[12px] text-gray-700">
                                        <p>{b.check_in} → {b.check_out}</p>
                                        <p className="text-[11px] text-gray-400">{b.nights} Night(s)</p>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#f4e6e6] text-[#5a1c1d]">
                                            {b.source_label}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 font-bold text-gray-900">
                                        ₹{Number(b.total_amount).toLocaleString('en-IN')}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge(
                                                b.status
                                            )}`}
                                        >
                                            {b.status_label}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right space-x-1.5">
                                        {b.status === 'CONFIRMED' && (
                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(b.id, 'CHECKED_IN')}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                            >
                                                Check In
                                            </button>
                                        )}
                                        {b.status === 'CHECKED_IN' && (
                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(b.id, 'CHECKED_OUT')}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                            >
                                                Check Out
                                            </button>
                                        )}
                                        {b.status !== 'CANCELLED' && b.status !== 'CHECKED_OUT' && (
                                            <button
                                                type="button"
                                                onClick={() => handleStatusChange(b.id, 'CANCELLED')}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                                            >
                                                Cancel
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default HotelBookings;