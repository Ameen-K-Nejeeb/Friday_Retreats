import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext } from 'react-router-dom';

const ROOMS_API = 'http://127.0.0.1:8000/api/hotels/my-property/rooms';
const AMENITIES_API = 'http://127.0.0.1:8000/api/hotels/my-property/amenities';

const STANDARD_AMENITIES = [
    'Wi-Fi',
    'Air Conditioning',
    'TV',
    'Mini Bar',
    'Room Service',
    'Balcony',
];

const INITIAL_ROOM_FORM = {
    name: '',
    room_category: 'Deluxe',
    description: '',
    bed_type: 'King',
    num_beds: 1,
    room_size_sqft: 450,
    max_adults: 2,
    max_children: 1,
    base_price: '',
    total_rooms: 5,
    selectedAmenities: ['Wi-Fi', 'Air Conditioning', 'Room Service'],
    is_active: true,
};

const HotelRooms = () => {
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const [activeSection, setActiveSection] = useState('ROOMS'); // ROOMS | CUSTOM_AMENITIES
    const [rooms, setRooms] = useState([]);
    const [customAmenities, setCustomAmenities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [toastMsg, setToastMsg] = useState('');

    // Room Modal
    const [modalOpen, setModalOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState(null);
    const [formData, setFormData] = useState(INITIAL_ROOM_FORM);
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');

    // Custom Amenity Form
    const [amenityForm, setAmenityForm] = useState({
        name: '',
        category: 'Room Features',
        description: '',
        icon: '☕',
    });
    const [savingAmenity, setSavingAmenity] = useState(false);

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const loadAll = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [roomsRes, amenRes] = await Promise.all([
                axios.get(`${ROOMS_API}/`, { headers }),
                axios.get(`${AMENITIES_API}/`, { headers }),
            ]);
            setRooms(roomsRes.data || []);
            setCustomAmenities(amenRes.data || []);
        } catch (err) {
            console.error('Failed to load rooms/amenities:', err);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    const openCreateModal = () => {
        setEditingRoom(null);
        setFormData(INITIAL_ROOM_FORM);
        setImageFile(null);
        setImagePreview('');
        setFormError('');
        setModalOpen(true);
    };

    const openEditModal = (room) => {
        setEditingRoom(room);
        setFormData({
            name: room.name || '',
            room_category: room.room_category || 'Standard',
            description: room.description || '',
            bed_type: room.bed_type || 'King',
            num_beds: room.num_beds || 1,
            room_size_sqft: room.room_size_sqft || 450,
            max_adults: room.max_adults || 2,
            max_children: room.max_children ?? 1,
            base_price: room.base_price || '',
            total_rooms: room.total_rooms || 1,
            selectedAmenities: Array.isArray(room.amenities) ? room.amenities : [],
            is_active: Boolean(room.is_active),
        });
        setImageFile(null);
        setImagePreview(room.image_url || '');
        setFormError('');
        setModalOpen(true);
    };

    const toggleAmenity = (label) => {
        setFormData((prev) => {
            const exists = prev.selectedAmenities.includes(label);
            return {
                ...prev,
                selectedAmenities: exists
                    ? prev.selectedAmenities.filter((a) => a !== label)
                    : [...prev.selectedAmenities, label],
            };
        });
    };

    const handleSaveRoom = async (e) => {
        e.preventDefault();
        setFormError('');
        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('name', formData.name.trim());
            payload.append('room_category', formData.room_category);
            payload.append('description', formData.description.trim());
            payload.append('bed_type', formData.bed_type.trim());
            payload.append('num_beds', String(formData.num_beds || 1));
            payload.append('room_size_sqft', String(formData.room_size_sqft || 450));
            payload.append('max_adults', String(formData.max_adults || 2));
            payload.append('max_children', String(formData.max_children ?? 0));
            payload.append('base_price', String(formData.base_price));
            payload.append('total_rooms', String(formData.total_rooms || 1));
            payload.append('amenities', JSON.stringify(formData.selectedAmenities));
            payload.append('is_active', formData.is_active ? 'true' : 'false');
            if (imageFile) payload.append('image', imageFile);

            const headers = {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'multipart/form-data',
            };

            if (editingRoom) {
                await axios.patch(`${ROOMS_API}/${editingRoom.id}/`, payload, { headers });
                showToast('Room type updated.');
            } else {
                await axios.post(`${ROOMS_API}/`, payload, { headers });
                showToast('New room type added.');
            }

            setModalOpen(false);
            loadAll();
            if (refreshDashboard) refreshDashboard();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to save room type.');
        } finally {
            setSaving(false);
        }
    };

    const handleCreateAmenity = async (e) => {
        e.preventDefault();
        if (!amenityForm.name.trim()) return;
        setSavingAmenity(true);
        try {
            await axios.post(`${AMENITIES_API}/`, amenityForm, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setAmenityForm({ name: '', category: 'Room Features', description: '', icon: '☕' });
            showToast('Custom amenity saved.');
            loadAll();
        } catch (err) {
            alert(err.response?.data?.name?.[0] || 'Could not create custom amenity.');
        } finally {
            setSavingAmenity(false);
        }
    };

    const handleDeleteAmenity = async (id) => {
        try {
            await axios.delete(`${AMENITIES_API}/${id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            showToast('Custom amenity removed.');
            loadAll();
        } catch (err) {
            alert('Failed to delete amenity.');
        }
    };

    const allAvailableAmenities = [
        ...STANDARD_AMENITIES,
        ...customAmenities.map((c) => c.name).filter((n) => !STANDARD_AMENITIES.includes(n)),
    ];

    const filteredRooms = rooms.filter((r) =>
        r.name.toLowerCase().includes(search.toLowerCase())
    );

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
                        Rooms &amp; Amenities
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Manage and monitor your hotel&apos;s room types, capacity specs, and custom amenities.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() =>
                            setActiveSection(activeSection === 'ROOMS' ? 'CUSTOM_AMENITIES' : 'ROOMS')
                        }
                        className="px-4 py-2 bg-white hover:bg-[#f7f2ef] text-[#5a1c1d] border border-[#e6dcd8] text-[12px] font-semibold rounded-xl transition cursor-pointer"
                    >
                        {activeSection === 'ROOMS' ? 'Custom Amenities' : '← Back to Rooms'}
                    </button>

                    {activeSection === 'ROOMS' && (
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="px-4 py-2 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[12px] font-semibold rounded-xl shadow-xs transition cursor-pointer"
                        >
                            + Add New Room
                        </button>
                    )}
                </div>
            </div>

            {activeSection === 'CUSTOM_AMENITIES' ? (
                /* Custom Amenities Builder View (Matches Figma) */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form
                        onSubmit={handleCreateAmenity}
                        className="lg:col-span-2 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4"
                    >
                        <div>
                            <h2 className="text-base font-bold text-[#4a1516]">Add Custom Amenities</h2>
                            <p className="text-[12px] text-gray-500">
                                Define unique amenities for bespoke room configurations.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Amenity Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g., Espresso Machine"
                                    value={amenityForm.name}
                                    onChange={(e) =>
                                        setAmenityForm((p) => ({ ...p, name: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Category *
                                </label>
                                <select
                                    value={amenityForm.category}
                                    onChange={(e) =>
                                        setAmenityForm((p) => ({ ...p, category: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                >
                                    <option value="Room Features">Room Features</option>
                                    <option value="Services">Services</option>
                                    <option value="Wellness & Dining">Wellness &amp; Dining</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Icon Selection *
                            </label>
                            <div className="flex flex-wrap gap-2">
                                {['☕', '🍷', '🌿', '🛁', '🔥', '🌄', '💆', '📶'].map((ic) => (
                                    <button
                                        key={ic}
                                        type="button"
                                        onClick={() => setAmenityForm((p) => ({ ...p, icon: ic }))}
                                        className={`w-10 h-10 rounded-xl text-lg border flex items-center justify-center cursor-pointer ${
                                            amenityForm.icon === ic
                                                ? 'border-[#5a1c1d] bg-[#f4e6e6]'
                                                : 'border-[#e6dcd8] bg-[#faf7f5]'
                                        }`}
                                    >
                                        {ic}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Description
                            </label>
                            <textarea
                                rows="2"
                                placeholder="Provide details shown to guests..."
                                value={amenityForm.description}
                                onChange={(e) =>
                                    setAmenityForm((p) => ({ ...p, description: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>

                        <div className="flex justify-end gap-2.5 pt-2">
                            <button
                                type="button"
                                onClick={() => setActiveSection('ROOMS')}
                                className="px-4 py-2 rounded-xl text-[12px] font-semibold text-gray-600 bg-gray-100 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={savingAmenity}
                                className="px-5 py-2 rounded-xl text-[12px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                            >
                                {savingAmenity ? 'Saving...' : 'Save Amenity'}
                            </button>
                        </div>
                    </form>

                    {/* Right Column: Guest Preview + Existing Custom Amenities */}
                    <div className="space-y-5">
                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                                Guest Preview
                            </p>
                            <div className="p-4 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex items-start gap-3">
                                <span className="text-2xl">{amenityForm.icon}</span>
                                <div>
                                    <p className="text-[14px] font-bold text-gray-900">
                                        {amenityForm.name || 'Espresso Machine'}
                                    </p>
                                    <span className="text-[10px] font-bold uppercase text-[#5a1c1d]">
                                        {amenityForm.category}
                                    </span>
                                    <p className="text-[12px] text-gray-500 mt-1">
                                        {amenityForm.description ||
                                            'Premium in-room espresso maker with complimentary pods.'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                                Existing Custom Amenities ({customAmenities.length})
                            </p>
                            {customAmenities.length === 0 ? (
                                <p className="text-[12px] text-gray-400">No custom amenities added yet.</p>
                            ) : (
                                <div className="space-y-2">
                                    {customAmenities.map((item) => (
                                        <div
                                            key={item.id}
                                            className="p-2.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex items-center justify-between"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <span>{item.icon}</span>
                                                <div>
                                                    <p className="text-[12px] font-bold text-gray-900">
                                                        {item.name}
                                                    </p>
                                                    <p className="text-[10px] text-gray-500">
                                                        {item.category}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteAmenity(item.id)}
                                                className="text-xs text-red-600 font-bold px-2 cursor-pointer"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* Room Categories Grid */
                <>
                    <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex items-center justify-between">
                        <input
                            type="text"
                            placeholder="Search rooms..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full max-w-sm px-3.5 py-2 text-[13px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl"
                        />
                        <span className="text-[12px] text-gray-500 font-medium">
                            {filteredRooms.length} room type(s)
                        </span>
                    </div>

                    {loading ? (
                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-10 text-center text-[13px] text-gray-500">
                            Loading room categories...
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredRooms.map((room) => (
                                <div
                                    key={room.id}
                                    className="bg-white border border-[#e8ded9] rounded-2xl overflow-hidden flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="h-40 bg-[#f4e6e6] relative overflow-hidden">
                                            {room.image_url ? (
                                                <img
                                                    src={room.image_url}
                                                    alt={room.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[#5a1c1d]/50 text-xs font-semibold">
                                                    {room.room_category}
                                                </div>
                                            )}
                                            <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/65 text-white">
                                                {room.room_category}
                                            </span>
                                            <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-[#5a1c1d] text-white text-[12px] font-bold">
                                                ₹{Number(room.base_price).toLocaleString('en-IN')} / night
                                            </span>
                                        </div>

                                        <div className="p-5">
                                            <h3 className="text-[16px] font-bold text-gray-900">
                                                {room.name}
                                            </h3>
                                            <p className="text-[12px] text-gray-500 mt-0.5">
                                                {room.max_adults} Adults • {room.num_beds} {room.bed_type} •{' '}
                                                {room.room_size_sqft} sqft
                                            </p>

                                            <div className="grid grid-cols-4 gap-1.5 mt-4 pt-3.5 border-t border-[#f0e8e4] text-center">
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase text-gray-400">
                                                        Total
                                                    </p>
                                                    <p className="text-[13px] font-bold text-gray-900">
                                                        {room.total_rooms}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase text-gray-400">
                                                        Avail
                                                    </p>
                                                    <p className="text-[13px] font-bold text-emerald-700">
                                                        {room.available_today}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase text-gray-400">
                                                        Booked
                                                    </p>
                                                    <p className="text-[13px] font-bold text-blue-700">
                                                        {room.booked_today}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase text-gray-400">
                                                        Blocked
                                                    </p>
                                                    <p className="text-[13px] font-bold text-amber-700">
                                                        {room.blocked_today}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="px-5 py-3 bg-[#fdfbf9] border-t border-[#ece3df] flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(room)}
                                            className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#f4e6e6] hover:bg-[#ebd5d5] text-[#5a1c1d] cursor-pointer"
                                        >
                                            Edit Room Type
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Add / Edit Room Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="px-6 py-4 border-b border-[#ece3df] flex items-center justify-between sticky top-0 bg-white z-10">
                            <h2 className="text-lg font-bold text-[#4a1516]">
                                {editingRoom ? 'Edit Room Type' : 'Add New Room'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-gray-400 hover:text-gray-700 text-xl font-bold cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSaveRoom} className="p-6 space-y-4">
                            {formError && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px]">
                                    {formError}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                        Room Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Royal Heritage Suite"
                                        value={formData.name}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, name: e.target.value }))
                                        }
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                        Room Type *
                                    </label>
                                    <select
                                        value={formData.room_category}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                room_category: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                                    >
                                        <option value="Standard">Standard</option>
                                        <option value="Deluxe">Deluxe</option>
                                        <option value="Suite">Suite</option>
                                        <option value="Premium">Premium Type</option>
                                        <option value="Penthouse">Penthouse</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                                        Max Adults
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.max_adults}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, max_adults: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                                        Max Children
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={formData.max_children}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                max_children: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                                        Bed Type
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.bed_type}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, bed_type: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                                        Num Beds
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={formData.num_beds}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, num_beds: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-600 mb-1">
                                        Size (sq ft)
                                    </label>
                                    <input
                                        type="number"
                                        min="50"
                                        value={formData.room_size_sqft}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                room_size_sqft: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                        Base Rate (per night ₹) *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        required
                                        value={formData.base_price}
                                        onChange={(e) =>
                                            setFormData((p) => ({ ...p, base_price: e.target.value }))
                                        }
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                        Total Physical Rooms *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={formData.total_rooms}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                total_rooms: e.target.value,
                                            }))
                                        }
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                    Description
                                </label>
                                <textarea
                                    rows="2"
                                    placeholder="Describe the room features and view..."
                                    value={formData.description}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, description: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1.5">
                                    Amenities
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {allAvailableAmenities.map((am) => {
                                        const active = formData.selectedAmenities.includes(am);
                                        return (
                                            <button
                                                key={am}
                                                type="button"
                                                onClick={() => toggleAmenity(am)}
                                                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition cursor-pointer ${
                                                    active
                                                        ? 'bg-[#5a1c1d] text-white border-[#5a1c1d]'
                                                        : 'bg-[#faf7f5] text-gray-700 border-[#e6dcd8]'
                                                }`}
                                            >
                                                {am}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-600 mb-1">
                                    Images (JPG, PNG — Max 5MB)
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) {
                                            setImageFile(f);
                                            setImagePreview(URL.createObjectURL(f));
                                        }
                                    }}
                                    className="text-[12px] text-gray-600"
                                />
                                {imagePreview && (
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="mt-2 h-24 w-36 object-cover rounded-xl border border-[#e6dcd8]"
                                    />
                                )}
                            </div>

                            <div className="pt-4 border-t border-[#ece3df] flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-[13px] font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                                >
                                    {saving ? 'Saving...' : 'Save Room'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HotelRooms;