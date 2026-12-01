import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate, useOutletContext } from 'react-router-dom';

const HotelNewBooking = () => {
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const [rooms, setRooms] = useState([]);
    const [form, setForm] = useState({
        source: 'WALK_IN',
        room_type_id: '',
        check_in: todayStr,
        check_out: tomorrowStr,
        num_rooms: 1,
        total_guests: 2,
        guest_name: '',
        guest_phone: '',
        guest_email: '',
        notes: '',
    });
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        const loadRooms = async () => {
            if (!token) return;
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/hotels/my-property/rooms/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const active = (res.data || []).filter((r) => r.is_active);
                setRooms(active);
                if (active.length > 0) {
                    setForm((prev) => ({ ...prev, room_type_id: String(active[0].id) }));
                }
            } catch (err) {
                console.error('Failed to load room categories:', err);
            }
        };
        loadRooms();
    }, [token]);

    const selectedRoom = rooms.find((r) => String(r.id) === String(form.room_type_id));
    const nights = Math.max(
        1,
        Math.round(
            (new Date(`${form.check_out}T00:00:00`) - new Date(`${form.check_in}T00:00:00`)) /
                (1000 * 60 * 60 * 24)
        ) || 1
    );
    const nightlyRate = selectedRoom ? Number(selectedRoom.base_price) : 0;
    const estimatedTotal = nightlyRate * Number(form.num_rooms || 1) * nights;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSaving(true);
        try {
            await axios.post(
                'http://127.0.0.1:8000/api/bookings/hotel/',
                {
                    ...form,
                    room_type_id: Number(form.room_type_id),
                    num_rooms: Number(form.num_rooms),
                    total_guests: Number(form.total_guests),
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (refreshDashboard) refreshDashboard();
            navigate('/hotel/bookings');
        } catch (err) {
            setErrorMsg(err.response?.data?.error || 'Unable to record booking.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-8 max-w-5xl w-full mx-auto">
            <div className="mb-6">
                <button
                    type="button"
                    onClick={() => navigate('/hotel/bookings')}
                    className="text-[12px] font-semibold text-[#5a1c1d] hover:underline mb-2 cursor-pointer"
                >
                    ← Back to Bookings
                </button>
                <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                    Add External Booking
                </h1>
                <p className="text-[13px] text-gray-500 mt-1">
                    Record a booking made directly with the hotel to deduct daily room availability automatically.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Columns */}
                <div className="lg:col-span-2 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-6">
                    {errorMsg && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-medium">
                            {errorMsg}
                        </div>
                    )}

                    {/* 1. Booking Source */}
                    <div>
                        <h2 className="text-[14px] font-bold text-[#4a1516] mb-3">
                            1. Booking Source
                        </h2>
                        <div className="grid grid-cols-3 gap-3">
                            {[
                                { value: 'WALK_IN', label: 'Walk-in' },
                                { value: 'PHONE', label: 'Phone' },
                                { value: 'OTHER', label: 'Other' },
                            ].map((src) => (
                                <button
                                    key={src.value}
                                    type="button"
                                    onClick={() => setForm((p) => ({ ...p, source: src.value }))}
                                    className={`py-2.5 px-4 rounded-xl text-[13px] font-semibold border transition cursor-pointer ${
                                        form.source === src.value
                                            ? 'bg-[#5a1c1d] text-white border-[#5a1c1d]'
                                            : 'bg-[#faf7f5] text-gray-700 border-[#e6dcd8] hover:bg-[#f3ece8]'
                                    }`}
                                >
                                    {src.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 2. Stay Details */}
                    <div className="space-y-4 pt-4 border-t border-[#f0e8e4]">
                        <h2 className="text-[14px] font-bold text-[#4a1516]">2. Stay Details</h2>

                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Room Type *
                            </label>
                            <select
                                required
                                value={form.room_type_id}
                                onChange={(e) => setForm((p) => ({ ...p, room_type_id: e.target.value }))}
                                className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                            >
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.id}>
                                        {r.name} — ₹{Number(r.base_price).toLocaleString('en-IN')}/night ({r.available_today} open today)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Check-in Date *
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={form.check_in}
                                    onChange={(e) => setForm((p) => ({ ...p, check_in: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Check-out Date *
                                </label>
                                <input
                                    type="date"
                                    required
                                    min={form.check_in}
                                    value={form.check_out}
                                    onChange={(e) => setForm((p) => ({ ...p, check_out: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Number of Rooms *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={form.num_rooms}
                                    onChange={(e) => setForm((p) => ({ ...p, num_rooms: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Total Guests *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={form.total_guests}
                                    onChange={(e) => setForm((p) => ({ ...p, total_guests: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Primary Guest Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Guest full name"
                                    value={form.guest_name}
                                    onChange={(e) => setForm((p) => ({ ...p, guest_name: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Phone Number
                                </label>
                                <input
                                    type="text"
                                    placeholder="+91 98765 43210"
                                    value={form.guest_phone}
                                    onChange={(e) => setForm((p) => ({ ...p, guest_phone: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    placeholder="guest@example.com"
                                    value={form.guest_email}
                                    onChange={(e) => setForm((p) => ({ ...p, guest_email: e.target.value }))}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Notes
                            </label>
                            <textarea
                                rows="2"
                                placeholder="Special requests, arrival time, or ID reference..."
                                value={form.notes}
                                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                    </div>
                </div>

                {/* Right Column: Availability Validation & Estimated Total */}
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 flex flex-col justify-between h-fit space-y-5">
                    <div className="space-y-4">
                        <h3 className="text-[14px] font-bold text-[#4a1516]">
                            Availability Validation
                        </h3>

                        <div className="p-3.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] space-y-2 text-[12px]">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Available Rooms:</span>
                                <span className="font-bold text-emerald-700">
                                    {selectedRoom ? selectedRoom.available_today : 0}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Requested:</span>
                                <span className="font-bold text-gray-900">{form.num_rooms}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Base Rate (per night):</span>
                                <span className="font-bold text-gray-900">
                                    ₹{nightlyRate.toLocaleString('en-IN')}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Nights:</span>
                                <span className="font-bold text-gray-900">{nights}</span>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-[#ece3df] flex items-center justify-between">
                            <span className="text-[13px] font-bold text-gray-700">Estimated Total</span>
                            <span className="text-xl font-bold text-[#5a1c1d]">
                                ₹{estimatedTotal.toLocaleString('en-IN')}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={() => navigate('/hotel/bookings')}
                            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !selectedRoom}
                            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] hover:bg-[#421314] text-white cursor-pointer disabled:opacity-60"
                        >
                            {saving ? 'Saving...' : 'Save Booking'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default HotelNewBooking;