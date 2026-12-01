import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000/api/hotels/my-property/inventory';

const formatISO = (d) => d.toISOString().split('T')[0];

const addDays = (iso, delta) => {
    const dt = new Date(`${iso}T00:00:00`);
    dt.setDate(dt.getDate() + delta);
    return formatISO(dt);
};

const HotelAvailability = () => {
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const [viewMode, setViewMode] = useState('WEEK'); // WEEK | MONTH
    const [startDate, setStartDate] = useState(formatISO(new Date()));
    const [roomFilter, setRoomFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [data, setData] = useState({ dates: [], matrix: [] });
    const [loading, setLoading] = useState(true);
    const [toastMsg, setToastMsg] = useState('');

    // Block Room Availability Modal
    const [blockModalOpen, setBlockModalOpen] = useState(false);
    const [blockForm, setBlockForm] = useState({
        room_type_id: '',
        start_date: formatISO(new Date()),
        end_date: formatISO(new Date()),
        blocked_rooms: 1,
        block_reason: 'Maintenance',
        notes: '',
    });
    const [savingBlock, setSavingBlock] = useState(false);
    const [blockError, setBlockError] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const daysCount = viewMode === 'WEEK' ? 7 : 28;

    const loadAvailability = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/`, {
                headers: { Authorization: `Bearer ${token}` },
                params: { start_date: startDate, days: daysCount },
            });
            setData(res.data || { dates: [], matrix: [] });
            if (res.data?.matrix?.length > 0 && !blockForm.room_type_id) {
                setBlockForm((p) => ({
                    ...p,
                    room_type_id: String(res.data.matrix[0].room_type_id),
                }));
            }
        } catch (err) {
            console.error('Failed to load availability:', err);
        } finally {
            setLoading(false);
        }
    }, [token, startDate, daysCount, blockForm.room_type_id]);

    useEffect(() => {
        loadAvailability();
    }, [loadAvailability]);

    const getCellStatus = (cell) => {
        if (cell.blocked_rooms > 0 && cell.available_rooms === 0) return 'Blocked';
        if (cell.available_rooms === 0) return 'Full';
        if (cell.available_rooms < 10) return 'Limited';
        return 'Available';
    };

    const statusBadgeClass = (st) => {
        switch (st) {
            case 'Available':
                return 'bg-emerald-50 text-emerald-800 border-emerald-200';
            case 'Limited':
                return 'bg-amber-50 text-amber-800 border-amber-200';
            case 'Full':
                return 'bg-red-50 text-red-800 border-red-200';
            case 'Blocked':
                return 'bg-slate-200 text-slate-800 border-slate-300';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };

    const openBlockModal = (roomTypeId = '', targetDate = startDate, currentBlocked = 1) => {
        setBlockError('');
        setBlockForm({
            room_type_id: roomTypeId
                ? String(roomTypeId)
                : String(data.matrix?.[0]?.room_type_id || ''),
            start_date: targetDate,
            end_date: targetDate,
            blocked_rooms: currentBlocked,
            block_reason: 'Maintenance',
            notes: '',
        });
        setBlockModalOpen(true);
    };

    const handleApplyBlock = async (e) => {
        e.preventDefault();
        setBlockError('');
        setSavingBlock(true);
        try {
            const res = await axios.post(
                `${API_BASE}/`,
                {
                    room_type_id: Number(blockForm.room_type_id),
                    start_date: blockForm.start_date,
                    end_date: blockForm.end_date,
                    blocked_rooms: Number(blockForm.blocked_rooms),
                    block_reason: blockForm.block_reason,
                    notes: blockForm.notes,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setBlockModalOpen(false);
            showToast(res.data.message || 'Room block applied.');
            loadAvailability();
            if (refreshDashboard) refreshDashboard();
        } catch (err) {
            setBlockError(err.response?.data?.error || 'Failed to block room availability.');
        } finally {
            setSavingBlock(false);
        }
    };

    const selectedBlockRow = data.matrix?.find(
        (m) => String(m.room_type_id) === String(blockForm.room_type_id)
    );
    const matchingDayCell = selectedBlockRow?.days?.find(
        (d) => d.date === blockForm.start_date
    );
    const currentlyAvailableForBlock = matchingDayCell
        ? matchingDayCell.total_rooms - matchingDayCell.booked_rooms
        : selectedBlockRow?.total_rooms || 0;
    const availableAfterBlocking = Math.max(
        0,
        currentlyAvailableForBlock - Number(blockForm.blocked_rooms || 0)
    );

    const visibleMatrix = (data.matrix || []).filter((row) =>
        roomFilter === 'ALL' ? true : String(row.room_type_id) === roomFilter
    );

    return (
        <div className="p-8 max-w-full w-full mx-auto space-y-6">
            {toastMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium">
                    {toastMsg}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                        Room Availability
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        View live room availability and booking status.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => openBlockModal()}
                    className="px-4 py-2.5 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold rounded-xl shadow-xs transition cursor-pointer self-start"
                >
                    Block Room Availability
                </button>
            </div>

            {/* Filter & View Bar */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                    <select
                        value={roomFilter}
                        onChange={(e) => setRoomFilter(e.target.value)}
                        className="px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-xl"
                    >
                        <option value="ALL">All Room Types</option>
                        {(data.matrix || []).map((m) => (
                            <option key={m.room_type_id} value={m.room_type_id}>
                                {m.room_type_name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-xl"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="Available">Available (&gt;10)</option>
                        <option value="Limited">Limited (&lt;10)</option>
                        <option value="Full">Full (0)</option>
                        <option value="Blocked">Blocked</option>
                    </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-xl bg-[#f7f2ef] p-1">
                        <button
                            type="button"
                            onClick={() => setViewMode('WEEK')}
                            className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                                viewMode === 'WEEK' ? 'bg-[#5a1c1d] text-white' : 'text-gray-600'
                            }`}
                        >
                            Week
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('MONTH')}
                            className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                                viewMode === 'MONTH' ? 'bg-[#5a1c1d] text-white' : 'text-gray-600'
                            }`}
                        >
                            Month
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setStartDate(addDays(startDate, -daysCount))}
                        className="px-2.5 py-1.5 rounded-xl border border-[#e6dcd8] text-[12px] font-semibold cursor-pointer"
                    >
                        ←
                    </button>
                    <button
                        type="button"
                        onClick={() => setStartDate(formatISO(new Date()))}
                        className="px-3 py-1.5 rounded-xl bg-[#f4e6e6] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer"
                    >
                        Today
                    </button>
                    <button
                        type="button"
                        onClick={() => setStartDate(addDays(startDate, daysCount))}
                        className="px-2.5 py-1.5 rounded-xl border border-[#e6dcd8] text-[12px] font-semibold cursor-pointer"
                    >
                        →
                    </button>
                </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-[12px] text-gray-600">
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                    Available (&gt;10)
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                    Limited (&lt;10)
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-red-50 border border-red-200 text-red-800 font-semibold">
                    Full (0)
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-slate-200 border border-slate-300 text-slate-800 font-semibold">
                    Blocked
                </span>
            </div>

            {loading ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-10 text-center text-[13px] text-gray-500">
                    Loading live availability calendar...
                </div>
            ) : viewMode === 'WEEK' ? (
                /* 7-Day Column Grid (Matches Figma Week View) */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                    {(data.dates || []).map((isoDate, dayIdx) => {
                        const dt = new Date(`${isoDate}T00:00:00`);
                        const weekday = dt
                            .toLocaleDateString('en-US', { weekday: 'short' })
                            .toUpperCase();
                        const dayLabel = dt
                            .toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                            .toUpperCase();

                        const dayTotals = visibleMatrix.reduce(
                            (acc, row) => {
                                const c = row.days[dayIdx];
                                if (c) {
                                    acc.avail += c.available_rooms;
                                    acc.total += c.total_rooms;
                                    acc.booked += c.booked_rooms;
                                    acc.blocked += c.blocked_rooms;
                                }
                                return acc;
                            },
                            { avail: 0, total: 0, booked: 0, blocked: 0 }
                        );

                        return (
                            <div
                                key={isoDate}
                                className="bg-white border border-[#e8ded9] rounded-2xl p-3.5 flex flex-col justify-between space-y-3"
                            >
                                <div>
                                    <div className="text-center pb-2.5 border-b border-[#f0e8e4]">
                                        <p className="text-[10px] font-bold text-gray-400">
                                            {weekday}
                                        </p>
                                        <p className="text-[13px] font-bold text-gray-900">
                                            {dayLabel}
                                        </p>
                                    </div>

                                    <div className="mt-2.5 p-2.5 rounded-xl bg-[#faf7f5] text-center">
                                        <p className="text-[10px] font-bold uppercase text-gray-400">
                                            Total Availability
                                        </p>
                                        <p className="text-base font-bold text-gray-900 mt-0.5">
                                            {dayTotals.avail} / {dayTotals.total}
                                        </p>
                                        <p className="text-[10px] text-gray-500 mt-1">
                                            Booked: {dayTotals.booked} • Blocked: {dayTotals.blocked}
                                        </p>
                                    </div>

                                    <div className="mt-3 space-y-1.5">
                                        {visibleMatrix.map((row) => {
                                            const cell = row.days[dayIdx];
                                            if (!cell) return null;
                                            const st = getCellStatus(cell);
                                            if (statusFilter !== 'ALL' && st !== statusFilter) {
                                                return null;
                                            }
                                            return (
                                                <div
                                                    key={row.room_type_id}
                                                    onClick={() =>
                                                        openBlockModal(
                                                            row.room_type_id,
                                                            isoDate,
                                                            cell.blocked_rooms
                                                        )
                                                    }
                                                    className={`p-2 rounded-lg border text-[11px] cursor-pointer transition ${statusBadgeClass(
                                                        st
                                                    )}`}
                                                >
                                                    <div className="flex items-center justify-between font-bold">
                                                        <span className="truncate max-w-[95px]">
                                                            {row.room_type_name}
                                                        </span>
                                                        <span>
                                                            {cell.available_rooms}/{cell.total_rooms}
                                                        </span>
                                                    </div>
                                                    <div className="text-[10px] opacity-80 mt-0.5">
                                                        {st}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* 28-Day Month Calendar Grid */
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {(data.dates || []).map((isoDate, dayIdx) => {
                        const dt = new Date(`${isoDate}T00:00:00`);
                        const dayNum = dt.getDate();
                        const monthShort = dt.toLocaleDateString('en-US', { month: 'short' });
                        const totalAvail = visibleMatrix.reduce(
                            (s, r) => s + (r.days[dayIdx]?.available_rooms || 0),
                            0
                        );
                        const totalCap = visibleMatrix.reduce(
                            (s, r) => s + (r.days[dayIdx]?.total_rooms || 0),
                            0
                        );
                        return (
                            <div
                                key={isoDate}
                                onClick={() => openBlockModal('', isoDate, 1)}
                                className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-xl p-3 cursor-pointer transition"
                            >
                                <div className="flex justify-between items-center">
                                    <span className="text-[12px] font-bold text-gray-900">
                                        {dayNum} {monthShort}
                                    </span>
                                    <span className="text-[11px] font-bold text-emerald-700">
                                        {totalAvail}/{totalCap}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Block Room Availability Modal */}
            {blockModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
                    <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-md w-full shadow-xl">
                        <div className="px-6 py-4 border-b border-[#ece3df] flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-bold text-[#4a1516]">
                                    Block Room Availability
                                </h3>
                                <p className="text-[11px] text-gray-500">
                                    Temporarily remove rooms from available inventory.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setBlockModalOpen(false)}
                                className="text-gray-400 hover:text-gray-700 text-xl font-bold cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleApplyBlock} className="p-6 space-y-4">
                            {blockError && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px]">
                                    {blockError}
                                </div>
                            )}

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Room Type
                                </label>
                                <select
                                    value={blockForm.room_type_id}
                                    onChange={(e) =>
                                        setBlockForm((p) => ({
                                            ...p,
                                            room_type_id: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                >
                                    {(data.matrix || []).map((m) => (
                                        <option key={m.room_type_id} value={m.room_type_id}>
                                            {m.room_type_name} ({m.total_rooms} total)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Start Date
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={blockForm.start_date}
                                        onChange={(e) =>
                                            setBlockForm((p) => ({
                                                ...p,
                                                start_date: e.target.value,
                                                end_date:
                                                    p.end_date < e.target.value
                                                        ? e.target.value
                                                        : p.end_date,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        End Date
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        min={blockForm.start_date}
                                        value={blockForm.end_date}
                                        onChange={(e) =>
                                            setBlockForm((p) => ({
                                                ...p,
                                                end_date: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Rooms to Block (0 to unblock)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    max={currentlyAvailableForBlock}
                                    value={blockForm.blocked_rooms}
                                    onChange={(e) =>
                                        setBlockForm((p) => ({
                                            ...p,
                                            blocked_rooms: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Reason for Blocking
                                </label>
                                <select
                                    value={blockForm.block_reason}
                                    onChange={(e) =>
                                        setBlockForm((p) => ({
                                            ...p,
                                            block_reason: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                >
                                    <option value="Maintenance">Maintenance</option>
                                    <option value="VIP Retreat Hold">VIP Retreat Hold</option>
                                    <option value="Deep Cleaning">Deep Cleaning</option>
                                    <option value="Seasonal Closure">Seasonal Closure</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Notes (Optional)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Add any specific details regarding this block..."
                                    value={blockForm.notes}
                                    onChange={(e) =>
                                        setBlockForm((p) => ({ ...p, notes: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>

                            <div className="p-3 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex justify-between text-[12px]">
                                <span className="text-gray-600">
                                    Currently Available: <strong>{currentlyAvailableForBlock}</strong>
                                </span>
                                <span className="text-[#5a1c1d] font-bold">
                                    Available After Blocking: {availableAfterBlocking}
                                </span>
                            </div>

                            <div className="pt-2 flex justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setBlockModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-[12px] font-semibold text-gray-600 bg-gray-100 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={savingBlock}
                                    className="px-5 py-2 rounded-xl text-[12px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                                >
                                    {savingBlock ? 'Applying...' : 'Apply Block'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HotelAvailability;