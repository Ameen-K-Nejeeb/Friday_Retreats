import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext } from 'react-router-dom';

const ROOMS_API = 'http://127.0.0.1:8000/api/hotels/my-property/rooms';
const ADJUST_API = 'http://127.0.0.1:8000/api/hotels/my-property/inventory/adjust-total';
const HISTORY_API = 'http://127.0.0.1:8000/api/hotels/my-property/inventory/history';

const HotelInventory = () => {
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const [tab, setTab] = useState('OVERVIEW'); // OVERVIEW | ADJUSTMENTS | HISTORY
    const [rooms, setRooms] = useState([]);
    const [logs, setLogs] = useState([]);
    const [selectedLog, setSelectedLog] = useState(null);
    const [loading, setLoading] = useState(true);
    const [toastMsg, setToastMsg] = useState('');

    // Adjust Room Inventory Form
    const [selectedRoomId, setSelectedRoomId] = useState('');
    const [newTotal, setNewTotal] = useState('');
    const [reason, setReason] = useState('New Rooms Added');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [adjustError, setAdjustError] = useState('');

    // History Filters
    const [historyRoomFilter, setHistoryRoomFilter] = useState('');
    const [historyReasonFilter, setHistoryReasonFilter] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const loadData = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [roomsRes, logsRes] = await Promise.all([
                axios.get(`${ROOMS_API}/`, { headers }),
                axios.get(`${HISTORY_API}/`, {
                    headers,
                    params: {
                        ...(historyRoomFilter ? { room_type_id: historyRoomFilter } : {}),
                        ...(historyReasonFilter ? { reason: historyReasonFilter } : {}),
                    },
                }),
            ]);
            const roomList = roomsRes.data || [];
            setRooms(roomList);
            setLogs(logsRes.data || []);
            if (roomList.length > 0 && !selectedRoomId) {
                setSelectedRoomId(String(roomList[0].id));
                setNewTotal(String(roomList[0].total_rooms));
            }
        } catch (err) {
            console.error('Failed to load inventory data:', err);
        } finally {
            setLoading(false);
        }
    }, [token, historyRoomFilter, historyReasonFilter, selectedRoomId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const currentRoom = rooms.find((r) => String(r.id) === String(selectedRoomId));
    const currentInvCount = currentRoom ? currentRoom.total_rooms : 0;
    const minAllowed = currentRoom ? currentRoom.min_allowed_inventory : 0;
    const parsedNewTotal = newTotal === '' ? currentInvCount : Number(newTotal);
    const delta = parsedNewTotal - currentInvCount;

    const handleSelectRoomForAdjust = (room) => {
        setSelectedRoomId(String(room.id));
        setNewTotal(String(room.total_rooms));
        setAdjustError('');
        setTab('ADJUSTMENTS');
    };

    const handleSaveAdjustment = async (e) => {
        e.preventDefault();
        setAdjustError('');
        setSaving(true);
        try {
            const res = await axios.post(
                `${ADJUST_API}/`,
                {
                    room_type_id: Number(selectedRoomId),
                    new_total_inventory: Number(newTotal),
                    reason,
                    notes,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            showToast(res.data.message || 'Inventory adjusted.');
            setNotes('');
            setTab('OVERVIEW');
            loadData();
            if (refreshDashboard) refreshDashboard();
        } catch (err) {
            setAdjustError(err.response?.data?.error || 'Failed to adjust inventory.');
        } finally {
            setSaving(false);
        }
    };

    const exportCSV = () => {
        const headers = ['Ref ID', 'Date & Time', 'Room', 'Prev Inv.', 'New Inv.', 'Change', 'Reason', 'Updated By'];
        const rows = logs.map((l) => [
            l.reference_code,
            new Date(l.created_at).toLocaleString(),
            l.room_type_name,
            l.previous_value,
            l.new_value,
            l.change_delta > 0 ? `+${l.change_delta}` : l.change_delta,
            l.reason,
            l.adjusted_by_name,
        ]);
        const csvContent =
            'data:text/csv;charset=utf-8,' +
            [headers, ...rows].map((e) => e.join(',')).join('\n');
        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csvContent));
        link.setAttribute('download', 'room_inventory_history.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const totalPhysical = rooms.reduce((s, r) => s + (r.total_rooms || 0), 0);
    const availableToday = rooms.reduce((s, r) => s + (r.available_today || 0), 0);
    const bookedToday = rooms.reduce((s, r) => s + (r.booked_today || 0), 0);
    const blockedToday = rooms.reduce((s, r) => s + (r.blocked_today || 0), 0);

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
                        Room Inventory
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Monitor and manage your hotel&apos;s total physical room inventory. Bookings do not reduce total inventory; they only affect daily availability.
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {[
                        { key: 'OVERVIEW', label: 'Overview' },
                        { key: 'ADJUSTMENTS', label: 'Adjustments' },
                        { key: 'HISTORY', label: 'History' },
                    ].map((item) => (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                                setSelectedLog(null);
                                setTab(item.key);
                            }}
                            className={`px-4 py-2 rounded-xl text-[12px] font-semibold transition cursor-pointer ${
                                tab === item.key
                                    ? 'bg-[#5a1c1d] text-white'
                                    : 'bg-white border border-[#e6dcd8] text-gray-700 hover:bg-[#f7f2ef]'
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Total Physical Rooms
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{totalPhysical}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                        Actual inventory base across {rooms.length} room types
                    </p>
                </div>
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Available Today
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1">{availableToday}</p>
                </div>
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Booked Today
                    </p>
                    <p className="text-2xl font-bold text-blue-700 mt-1">{bookedToday}</p>
                </div>
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Blocked Today
                    </p>
                    <p className="text-2xl font-bold text-amber-700 mt-1">{blockedToday}</p>
                </div>
            </div>

            {tab === 'OVERVIEW' && (
                <div className="bg-white border border-[#e8ded9] rounded-2xl overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-[#f7f2ef] border-b border-[#e8ded9] text-[11px] font-bold uppercase text-gray-500">
                                <th className="py-3.5 px-5">Room Details</th>
                                <th className="py-3.5 px-4 text-center">Total Inventory</th>
                                <th className="py-3.5 px-4 text-center">Available (Live)</th>
                                <th className="py-3.5 px-4 text-center">Booked</th>
                                <th className="py-3.5 px-4 text-center">Blocked</th>
                                <th className="py-3.5 px-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f0e8e4] text-[13px]">
                            {rooms.map((r) => (
                                <tr key={r.id}>
                                    <td className="py-4 px-5">
                                        <p className="font-bold text-gray-900">{r.name}</p>
                                        <p className="text-[11px] text-gray-500">
                                            {r.room_category} • {r.bed_type}
                                        </p>
                                    </td>
                                    <td className="py-4 px-4 text-center font-bold text-gray-900">
                                        {r.total_rooms}
                                    </td>
                                    <td className="py-4 px-4 text-center font-bold text-emerald-700">
                                        {r.available_today}
                                    </td>
                                    <td className="py-4 px-4 text-center font-semibold text-blue-700">
                                        {r.booked_today}
                                    </td>
                                    <td className="py-4 px-4 text-center font-semibold text-amber-700">
                                        {r.blocked_today}
                                    </td>
                                    <td className="py-4 px-5 text-right">
                                        <button
                                            type="button"
                                            onClick={() => handleSelectRoomForAdjust(r)}
                                            className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#f4e6e6] hover:bg-[#ebd5d5] text-[#5a1c1d] cursor-pointer"
                                        >
                                            ADJUST
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'ADJUSTMENTS' && (
                <form
                    onSubmit={handleSaveAdjustment}
                    className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                >
                    <div className="lg:col-span-2 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4">
                        <div>
                            <h2 className="text-base font-bold text-[#4a1516]">
                                Adjust Room Inventory
                            </h2>
                            <p className="text-[12px] text-gray-500">
                                Security Notice: Only authorized personnel can perform inventory adjustments. This action will be logged.
                            </p>
                        </div>

                        {adjustError && (
                            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px]">
                                {adjustError}
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                    Room Type
                                </label>
                                <select
                                    value={selectedRoomId}
                                    onChange={(e) => {
                                        const rm = rooms.find((r) => String(r.id) === e.target.value);
                                        setSelectedRoomId(e.target.value);
                                        if (rm) setNewTotal(String(rm.total_rooms));
                                    }}
                                    className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                >
                                    {rooms.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name} (Current: {r.total_rooms})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                    New Total Inventory *
                                </label>
                                <input
                                    type="number"
                                    min={minAllowed}
                                    required
                                    value={newTotal}
                                    onChange={(e) => setNewTotal(e.target.value)}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                                <p className="text-[11px] text-gray-500 mt-1">
                                    Minimum Allowed Inventory: <strong>{minAllowed}</strong> (sum of currently booked and blocked rooms)
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                Adjustment Reason
                            </label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                            >
                                <option value="New Rooms Added">New Rooms Added</option>
                                <option value="Rooms Permanently Removed">Rooms Permanently Removed</option>
                                <option value="Wing Renovation">Wing Renovation</option>
                                <option value="Inventory Audit Correction">Inventory Audit Correction</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                Notes (Optional)
                            </label>
                            <textarea
                                rows="2"
                                placeholder="Describe the reason for this inventory adjustment..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>

                        <div className="flex justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setTab('OVERVIEW')}
                                className="px-4 py-2 rounded-xl text-[12px] font-semibold text-gray-600 bg-gray-100 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-5 py-2 rounded-xl text-[12px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                            >
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>

                    {/* Live Impact Preview */}
                    <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 h-fit space-y-3">
                        <h3 className="text-[14px] font-bold text-[#4a1516]">Live Impact Preview</h3>
                        <div className="p-4 rounded-xl bg-[#faf7f5] border border-[#ece3df] space-y-2 text-[13px]">
                            <p className="font-bold text-gray-900">
                                {currentRoom?.name || 'Select Room'}
                            </p>
                            <p className="text-gray-700">
                                Current: <strong>{currentInvCount}</strong> → New:{' '}
                                <strong>{parsedNewTotal}</strong>{' '}
                                <span
                                    className={`font-bold ${
                                        delta >= 0 ? 'text-emerald-700' : 'text-red-700'
                                    }`}
                                >
                                    (Change: {delta >= 0 ? `+${delta}` : delta} Rooms)
                                </span>
                            </p>
                        </div>
                    </div>
                </form>
            )}

            {tab === 'HISTORY' && selectedLog && (
                /* Adjustment Detail View (INV-1024) */
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-5">
                    <div className="flex items-center justify-between border-b border-[#ece3df] pb-4">
                        <div>
                            <button
                                type="button"
                                onClick={() => setSelectedLog(null)}
                                className="text-[12px] font-semibold text-[#5a1c1d] hover:underline mb-1 cursor-pointer"
                            >
                                ← Back to Inventory History
                            </button>
                            <h2 className="text-lg font-bold text-[#4a1516]">
                                Adjustment Detail: {selectedLog.reference_code}
                            </h2>
                        </div>
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                            COMPLETED • AUDIT TRAIL
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
                        <div className="p-4 rounded-xl bg-[#faf7f5]">
                            <p className="text-[11px] font-bold uppercase text-gray-400">Room Type</p>
                            <p className="font-bold text-gray-900 mt-1">{selectedLog.room_type_name}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#faf7f5]">
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                                Date of Adjustment
                            </p>
                            <p className="font-bold text-gray-900 mt-1">
                                {new Date(selectedLog.created_at).toLocaleString()}
                            </p>
                        </div>
                        <div className="p-4 rounded-xl bg-[#faf7f5]">
                            <p className="text-[11px] font-bold uppercase text-gray-400">Updated By</p>
                            <p className="font-bold text-gray-900 mt-1">
                                {selectedLog.adjusted_by_name}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-center p-4 rounded-xl border border-[#ece3df]">
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                                Previous Inventory
                            </p>
                            <p className="text-xl font-bold text-gray-900 mt-1">
                                {selectedLog.previous_value}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">New Inventory</p>
                            <p className="text-xl font-bold text-gray-900 mt-1">
                                {selectedLog.new_value}
                            </p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">Change</p>
                            <p className="text-xl font-bold text-[#5a1c1d] mt-1">
                                {selectedLog.change_delta > 0
                                    ? `+${selectedLog.change_delta}`
                                    : selectedLog.change_delta}
                            </p>
                        </div>
                    </div>

                    <div>
                        <p className="text-[12px] font-bold text-gray-700">
                            Reason: <span className="font-normal">{selectedLog.reason}</span>
                        </p>
                        {selectedLog.notes && (
                            <p className="text-[12px] text-gray-600 mt-1">
                                Notes: &ldquo;{selectedLog.notes}&rdquo;
                            </p>
                        )}
                    </div>
                </div>
            )}

            {tab === 'HISTORY' && !selectedLog && (
                /* Inventory History Table */
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-bold text-[#4a1516]">Inventory History</h2>
                            <p className="text-[12px] text-gray-500">
                                Track all changes made to hotel room inventory and blocks.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={exportCSV}
                            className="px-3.5 py-2 rounded-xl bg-[#f4e6e6] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer self-start"
                        >
                            Export CSV
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <select
                            value={historyRoomFilter}
                            onChange={(e) => setHistoryRoomFilter(e.target.value)}
                            className="px-3 py-1.5 text-[12px] bg-white border border-[#e6dcd8] rounded-xl"
                        >
                            <option value="">All Room Types</option>
                            {rooms.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.name}
                                </option>
                            ))}
                        </select>
                        <input
                            type="text"
                            placeholder="Filter by reason..."
                            value={historyReasonFilter}
                            onChange={(e) => setHistoryReasonFilter(e.target.value)}
                            className="px-3 py-1.5 text-[12px] border border-[#e6dcd8] rounded-xl"
                        />
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[12px]">
                            <thead>
                                <tr className="bg-[#f7f2ef] border-b border-[#e8ded9] text-[10px] font-bold uppercase text-gray-500">
                                    <th className="py-3 px-3">Ref</th>
                                    <th className="py-3 px-3">Date &amp; Time</th>
                                    <th className="py-3 px-3">Room</th>
                                    <th className="py-3 px-3">Prev. Inv.</th>
                                    <th className="py-3 px-3">New Inv.</th>
                                    <th className="py-3 px-3">Change</th>
                                    <th className="py-3 px-3">Reason</th>
                                    <th className="py-3 px-3">Updated By</th>
                                    <th className="py-3 px-3 text-right">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#f0e8e4]">
                                {logs.map((l) => (
                                    <tr key={l.id} className="hover:bg-[#fdfbf9]">
                                        <td className="py-3 px-3 font-bold text-[#5a1c1d]">
                                            {l.reference_code}
                                        </td>
                                        <td className="py-3 px-3 text-gray-600">
                                            {new Date(l.created_at).toLocaleString()}
                                        </td>
                                        <td className="py-3 px-3 font-semibold text-gray-900">
                                            {l.room_type_name}
                                        </td>
                                        <td className="py-3 px-3">{l.previous_value}</td>
                                        <td className="py-3 px-3">{l.new_value}</td>
                                        <td className="py-3 px-3 font-bold">
                                            {l.change_delta > 0 ? `+${l.change_delta}` : l.change_delta}
                                        </td>
                                        <td className="py-3 px-3">{l.reason}</td>
                                        <td className="py-3 px-3 text-gray-600">
                                            {l.adjusted_by_name}
                                        </td>
                                        <td className="py-3 px-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedLog(l)}
                                                className="text-[#5a1c1d] font-semibold hover:underline cursor-pointer"
                                            >
                                                View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HotelInventory;