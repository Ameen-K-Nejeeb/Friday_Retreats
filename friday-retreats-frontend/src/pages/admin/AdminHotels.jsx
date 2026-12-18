import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext, useNavigate, useLocation } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000/api/hotels';

const INITIAL_FORM = {
    name: '',
    tagline: '',
    description: '',
    location: '',
    address: '',
    city: '',
    state: 'Kerala',
    pincode: '',
    contact_email: '',
    contact_phone: '',
    star_rating: 4,
    check_in_time: '14:00',
    check_out_time: '11:00',
    amenitiesText: 'Free Wi-Fi, Breakfast Included, Mountain View, Parking',
    manager_id: '',
    is_active: true,
};

const AdminHotels = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const baseRoute = location.pathname.startsWith('/staff') ? '/staff' : '/admin';

    const { token, role } = useSelector((state) => state.auth);
    const outletContext = useOutletContext() || {};
    const { hasPermission } = outletContext;

    const isAdmin = role === 'ADMIN';
    const canCreate =
        isAdmin || !hasPermission || hasPermission('hotels.create') || hasPermission('properties.create');
    const canEdit =
        isAdmin || !hasPermission || hasPermission('hotels.edit') || hasPermission('hotels.update') || hasPermission('properties.edit');
    const canDelete = isAdmin;

    const [hotels, setHotels] = useState([]);
    const [managers, setManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingHotel, setEditingHotel] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState('');
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [toastMsg, setToastMsg] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const fetchHotelsAndManagers = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const [hotelsRes, managersRes] = await Promise.all([
                axios.get(`${API_BASE}/`, {
                    headers,
                    params: search.trim() ? { search: search.trim() } : {},
                }),
                axios.get(`${API_BASE}/available-managers/`, { headers }),
            ]);
            setHotels(hotelsRes.data || []);
            setManagers(managersRes.data || []);
        } catch (err) {
            console.error('Failed to load properties:', err);
            setErrorMsg(
                err.response?.data?.detail ||
                    err.response?.data?.error ||
                    'Unable to load hotel properties.'
            );
        } finally {
            setLoading(false);
        }
    }, [token, search]);

    useEffect(() => {
        fetchHotelsAndManagers();
    }, [fetchHotelsAndManagers]);

    const openCreateModal = () => {
        setEditingHotel(null);
        setFormData(INITIAL_FORM);
        setCoverFile(null);
        setCoverPreview('');
        setErrorMsg('');
        setModalOpen(true);
    };

    const openEditModal = (hotel) => {
        setEditingHotel(hotel);
        setFormData({
            name: hotel.name || '',
            tagline: hotel.tagline || '',
            description: hotel.description || '',
            location: hotel.location || '',
            address: hotel.address || '',
            city: hotel.city || '',
            state: hotel.state || 'Kerala',
            pincode: hotel.pincode || '',
            contact_email: hotel.contact_email || '',
            contact_phone: hotel.contact_phone || '',
            star_rating: hotel.star_rating || 4,
            check_in_time: (hotel.check_in_time || '14:00:00').slice(0, 5),
            check_out_time: (hotel.check_out_time || '11:00:00').slice(0, 5),
            amenitiesText: Array.isArray(hotel.amenities) ? hotel.amenities.join(', ') : '',
            manager_id: hotel.manager_id ? String(hotel.manager_id) : '',
            is_active: Boolean(hotel.is_active),
        });
        setCoverFile(null);
        setCoverPreview(hotel.cover_image_url || '');
        setErrorMsg('');
        setModalOpen(true);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleCoverChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCoverFile(file);
        setCoverPreview(URL.createObjectURL(file));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!formData.name.trim() || !formData.location.trim()) {
            setErrorMsg('Property name and location are required.');
            return;
        }

        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('name', formData.name.trim());
            payload.append('tagline', formData.tagline.trim());
            payload.append('description', formData.description.trim());
            payload.append('location', formData.location.trim());
            payload.append('address', formData.address.trim());
            payload.append('city', formData.city.trim());
            payload.append('state', formData.state.trim());
            payload.append('pincode', formData.pincode.trim());
            payload.append('contact_email', formData.contact_email.trim());
            payload.append('contact_phone', formData.contact_phone.trim());
            payload.append('star_rating', String(formData.star_rating));
            payload.append('check_in_time', formData.check_in_time);
            payload.append('check_out_time', formData.check_out_time);
            payload.append('is_active', formData.is_active ? 'true' : 'false');
            payload.append('manager_id', formData.manager_id || '');

            const amenitiesList = formData.amenitiesText
                .split(',')
                .map((item) => item.trim())
                .filter(Boolean);
            payload.append('amenities', JSON.stringify(amenitiesList));

            if (coverFile) {
                payload.append('cover_image', coverFile);
            }

            const headers = {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'multipart/form-data',
            };

            if (editingHotel) {
                await axios.patch(`${API_BASE}/${editingHotel.id}/`, payload, { headers });
                showToast('Property updated successfully.');
            } else {
                await axios.post(`${API_BASE}/`, payload, { headers });
                showToast('New property added successfully.');
            }

            setModalOpen(false);
            fetchHotelsAndManagers();
        } catch (err) {
            const data = err.response?.data;
            if (typeof data === 'string') {
                setErrorMsg(data);
            } else if (data?.error) {
                setErrorMsg(data.error);
            } else if (data && typeof data === 'object') {
                const firstErr = Object.entries(data)
                    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
                    .join(' | ');
                setErrorMsg(firstErr || 'Failed to save property.');
            } else {
                setErrorMsg('Failed to save property.');
            }
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (hotel) => {
        if (!window.confirm(`Delete "${hotel.name}" permanently? This will also remove its room types and inventory.`)) {
            return;
        }
        try {
            await axios.delete(`${API_BASE}/${hotel.id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            showToast(`Deleted "${hotel.name}".`);
            fetchHotelsAndManagers();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete property.');
        }
    };

    const filteredHotels = hotels.filter((h) => {
        if (statusFilter === 'ACTIVE') return h.is_active;
        if (statusFilter === 'INACTIVE') return !h.is_active;
        if (statusFilter === 'UNASSIGNED') return !h.manager_id;
        return true;
    });

    const totalProperties = hotels.length;
    const activeProperties = hotels.filter((h) => h.is_active).length;
    const totalRooms = hotels.reduce((sum, h) => sum + (h.total_physical_rooms || 0), 0);
    const availableToday = hotels.reduce((sum, h) => sum + (h.available_today || 0), 0);

    return (
        <div className="p-8 max-w-7xl w-full mx-auto">
            {/* Toast Banner */}
            {toastMsg && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium flex items-center justify-between">
                    <span>{toastMsg}</span>
                    <button
                        type="button"
                        onClick={() => setToastMsg('')}
                        className="text-emerald-700 font-bold cursor-pointer"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                        Hotels &amp; Retreat Properties
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Manage partner properties, room capacities, and assign Hotel Staff managers.
                    </p>
                </div>

                {canCreate && (
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-4 py-2.5 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                    >
                        <span className="text-base leading-none">+</span>
                        <span>Add Property</span>
                    </button>
                )}
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Total Properties
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1.5">{totalProperties}</p>
                    <p className="text-[12px] text-gray-500 mt-1">{activeProperties} active listings</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Total Room Inventory
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-1.5">{totalRooms}</p>
                    <p className="text-[12px] text-gray-500 mt-1">Across all active categories</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Available Tonight
                    </p>
                    <p className="text-2xl font-bold text-emerald-700 mt-1.5">{availableToday}</p>
                    <p className="text-[12px] text-gray-500 mt-1">Unblocked &amp; ready to book</p>
                </div>

                <div className="bg-white border border-[#e8ded9] rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Hotel Managers
                    </p>
                    <p className="text-2xl font-bold text-[#5a1c1d] mt-1.5">{managers.length}</p>
                    <p className="text-[12px] text-gray-500 mt-1">Registered HOTEL_STAFF accounts</p>
                </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <svg
                        className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search by hotel name, location, or city..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-[13px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'ALL', label: 'All' },
                        { key: 'ACTIVE', label: 'Active' },
                        { key: 'INACTIVE', label: 'Inactive' },
                        { key: 'UNASSIGNED', label: 'Needs Manager' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                                statusFilter === tab.key
                                    ? 'bg-[#5a1c1d] text-white'
                                    : 'bg-[#f7f2ef] text-gray-600 hover:bg-[#eee5e0]'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Property Cards Grid */}
            {loading ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center text-[13px] text-gray-500">
                    Loading properties...
                </div>
            ) : filteredHotels.length === 0 ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center">
                    <h3 className="text-base font-bold text-gray-900">No properties found</h3>
                    <p className="text-[13px] text-gray-500 mt-1">
                        {canCreate
                            ? 'Add your first retreat hotel property and assign a Hotel Staff manager.'
                            : 'No properties match your current filter.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredHotels.map((hotel) => (
                        <div
                            key={hotel.id}
                            onClick={() => navigate(`${baseRoute}/hotels/${hotel.id}`)}
                            className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between transition cursor-pointer"
                        >
                            <div>
                                {/* Cover Image */}
                                <div className="h-44 bg-[#f4e6e6] relative overflow-hidden">
                                    {hotel.cover_image_url ? (
                                        <img
                                            src={hotel.cover_image_url}
                                            alt={hotel.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex flex-col items-center justify-center text-[#5a1c1d]/60">
                                            <svg className="w-10 h-10 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                            </svg>
                                            <span className="text-[11px] font-semibold">No Cover Image</span>
                                        </div>
                                    )}

                                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                hotel.is_active
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-gray-700 text-white'
                                            }`}
                                        >
                                            {hotel.is_active ? 'ACTIVE' : 'INACTIVE'}
                                        </span>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/65 text-amber-300">
                                            {'★'.repeat(hotel.star_rating || 4)}
                                        </span>
                                    </div>
                                </div>

                                {/* Card Body */}
                                <div className="p-5">
                                    <h3 className="text-[16px] font-bold text-gray-900 leading-snug">
                                        {hotel.name}
                                    </h3>
                                    <p className="text-[12px] text-gray-500 mt-0.5">{hotel.location}</p>

                                    {hotel.tagline && (
                                        <p className="text-[12px] text-gray-600 mt-2 line-clamp-2">
                                            {hotel.tagline}
                                        </p>
                                    )}

                                    {/* Inventory Stats */}
                                    <div className="grid grid-cols-3 gap-2 mt-4 pt-3.5 border-t border-[#f0e8e4] text-center">
                                        <div>
                                            <p className="text-[10px] uppercase font-bold text-gray-400">Categories</p>
                                            <p className="text-[14px] font-bold text-gray-900 mt-0.5">
                                                {hotel.total_room_types}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] uppercase font-bold text-gray-400">Total Rooms</p>
                                            <p className="text-[14px] font-bold text-gray-900 mt-0.5">
                                                {hotel.total_physical_rooms}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] uppercase font-bold text-gray-400">Open Today</p>
                                            <p className="text-[14px] font-bold text-emerald-700 mt-0.5">
                                                {hotel.available_today}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Assigned Manager Pill */}
                                    <div className="mt-4 px-3 py-2 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-gray-500">Manager:</span>
                                        {hotel.manager_name ? (
                                            <span className="text-[12px] font-bold text-[#5a1c1d] truncate max-w-[175px]">
                                                {hotel.manager_name}
                                            </span>
                                        ) : (
                                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                                                Unassigned
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Actions Footer */}
                            <div
                                onClick={(e) => e.stopPropagation()}
                                className="px-5 py-3 bg-[#fdfbf9] border-t border-[#ece3df] flex items-center justify-between gap-2"
                            >
                                <button
                                    type="button"
                                    onClick={() => navigate(`${baseRoute}/hotels/${hotel.id}`)}
                                    className="text-[12px] font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                                >
                                    View Rooms →
                                </button>

                                {(canEdit || canDelete) && (
                                    <div className="flex items-center gap-2">
                                        {canEdit && (
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(hotel)}
                                                className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#f4e6e6] hover:bg-[#ebd5d5] text-[#5a1c1d] transition cursor-pointer"
                                            >
                                                Edit &amp; Assign
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(hotel)}
                                                className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-red-600 hover:bg-red-50 transition cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create / Edit Property Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
                        <div className="px-6 py-4 border-b border-[#ece3df] flex items-center justify-between sticky top-0 bg-white z-10">
                            <h2 className="text-lg font-bold text-[#4a1516]">
                                {editingHotel ? `Edit ${editingHotel.name}` : 'Add New Retreat Property'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="text-gray-400 hover:text-gray-700 text-xl font-bold cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {errorMsg && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[12px] font-medium">
                                    {errorMsg}
                                </div>
                            )}

                            {/* Cover Photo Upload */}
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                    Property Cover Image
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-28 h-20 rounded-xl bg-[#f7f2ef] border border-[#e6dcd8] overflow-hidden flex items-center justify-center shrink-0">
                                        {coverPreview ? (
                                            <img
                                                src={coverPreview}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-[11px] text-gray-400">Preview</span>
                                        )}
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleCoverChange}
                                        className="text-[12px] text-gray-600 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-[12px] file:font-semibold file:bg-[#f4e6e6] file:text-[#5a1c1d] hover:file:bg-[#ebd5d5] cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* Basic Details */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Property Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="name"
                                        required
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="e.g., Mist Valley Resort"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Location / Region *
                                    </label>
                                    <input
                                        type="text"
                                        name="location"
                                        required
                                        value={formData.location}
                                        onChange={handleChange}
                                        placeholder="e.g., Munnar, Idukki"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            </div>

                            {/* Assign Hotel Manager */}
                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Assign Hotel Staff Manager
                                </label>
                                <select
                                    name="manager_id"
                                    value={formData.manager_id}
                                    onChange={handleChange}
                                    className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                >
                                    <option value="">-- Unassigned --</option>
                                    {managers.map((mgr) => (
                                        <option key={mgr.id} value={mgr.id}>
                                            {mgr.full_name} ({mgr.email})
                                            {mgr.assigned_hotel_id && mgr.assigned_hotel_id !== editingHotel?.id
                                                ? ` — Currently at ${mgr.assigned_hotel_name}`
                                                : ''}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-gray-400 mt-1">
                                    Only users with the HOTEL_STAFF role appear here.
                                </p>
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Tagline
                                </label>
                                <input
                                    type="text"
                                    name="tagline"
                                    value={formData.tagline}
                                    onChange={handleChange}
                                    placeholder="Boutique hilltop sanctuary overlooking tea estates"
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Description
                                </label>
                                <textarea
                                    name="description"
                                    rows="3"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Overview of the retreat property, surroundings, and guest experience..."
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            {/* Address & City */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        City / Town
                                    </label>
                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleChange}
                                        placeholder="Munnar"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        State
                                    </label>
                                    <input
                                        type="text"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleChange}
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Pincode
                                    </label>
                                    <input
                                        type="text"
                                        name="pincode"
                                        value={formData.pincode}
                                        onChange={handleChange}
                                        placeholder="685612"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Full Street Address
                                </label>
                                <input
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            {/* Contact, Rating & Check-in/out */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Property Contact Email
                                    </label>
                                    <input
                                        type="email"
                                        name="contact_email"
                                        value={formData.contact_email}
                                        onChange={handleChange}
                                        placeholder="frontdesk@property.com"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Property Contact Phone
                                    </label>
                                    <input
                                        type="text"
                                        name="contact_phone"
                                        value={formData.contact_phone}
                                        onChange={handleChange}
                                        placeholder="+919876543210"
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Star Rating
                                    </label>
                                    <select
                                        name="star_rating"
                                        value={formData.star_rating}
                                        onChange={handleChange}
                                        className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    >
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <option key={star} value={star}>
                                                {star} Star
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Check-in Time
                                    </label>
                                    <input
                                        type="time"
                                        name="check_in_time"
                                        value={formData.check_in_time}
                                        onChange={handleChange}
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                        Check-out Time
                                    </label>
                                    <input
                                        type="time"
                                        name="check_out_time"
                                        value={formData.check_out_time}
                                        onChange={handleChange}
                                        className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                    Amenities (comma-separated)
                                </label>
                                <input
                                    type="text"
                                    name="amenitiesText"
                                    value={formData.amenitiesText}
                                    onChange={handleChange}
                                    placeholder="Free Wi-Fi, Swimming Pool, Spa, Bonfire, Parking"
                                    className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="is_active"
                                    checked={formData.is_active}
                                    onChange={handleChange}
                                    className="w-4 h-4 accent-[#5a1c1d] rounded"
                                />
                                <span className="text-[13px] font-medium text-gray-700">
                                    Property is active and visible for retreat packages
                                </span>
                            </label>

                            <div className="pt-4 border-t border-[#ece3df] flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-xl text-[13px] font-semibold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] hover:bg-[#421314] text-white transition cursor-pointer disabled:opacity-60"
                                >
                                    {saving
                                        ? 'Saving...'
                                        : editingHotel
                                        ? 'Save Changes'
                                        : 'Create Property'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminHotels;