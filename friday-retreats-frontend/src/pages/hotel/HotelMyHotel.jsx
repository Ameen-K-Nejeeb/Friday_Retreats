import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useOutletContext } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000/api/hotels/my-property';

const HotelMyHotel = () => {
    const { token } = useSelector((state) => state.auth);
    const { refreshDashboard } = useOutletContext() || {};

    const [loading, setLoading] = useState(true);
    const [assigned, setAssigned] = useState(true);
    const [hotel, setHotel] = useState(null);
    const [editing, setEditing] = useState(false);

    const [form, setForm] = useState({
        name: '',
        location: '',
        description: '',
        address: '',
        map_coordinates: '',
        contact_email: '',
        contact_phone: '',
        star_rating: 4,
        amenitiesText: '',
    });
    const [coverFile, setCoverFile] = useState(null);
    const [saving, setSaving] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    const showToast = (msg) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(''), 3500);
    };

    const loadProperty = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await axios.get(`${API_BASE}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.data.assigned) {
                setAssigned(false);
                return;
            }
            const d = res.data;
            setAssigned(true);
            setHotel(d);
            setForm({
                name: d.name || '',
                location: d.location || '',
                description: d.description || '',
                address: d.address || '',
                map_coordinates: d.map_coordinates || '',
                contact_email: d.contact_email || '',
                contact_phone: d.contact_phone || '',
                star_rating: d.star_rating || 4,
                amenitiesText: Array.isArray(d.amenities) ? d.amenities.join(', ') : '',
            });
        } catch (err) {
            console.error('Failed to load assigned hotel:', err);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadProperty();
    }, [loadProperty]);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('name', form.name.trim());
            payload.append('location', form.location.trim());
            payload.append('description', form.description.trim());
            payload.append('address', form.address.trim());
            payload.append('map_coordinates', form.map_coordinates.trim());
            payload.append('contact_email', form.contact_email.trim());
            payload.append('contact_phone', form.contact_phone.trim());
            payload.append('star_rating', String(form.star_rating));
            payload.append(
                'amenities',
                JSON.stringify(
                    form.amenitiesText
                        .split(',')
                        .map((a) => a.trim())
                        .filter(Boolean)
                )
            );
            if (coverFile) payload.append('cover_image', coverFile);

            const res = await axios.patch(`${API_BASE}/`, payload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                },
            });
            setHotel(res.data);
            setEditing(false);
            setCoverFile(null);
            showToast('Hotel details updated successfully.');
            if (refreshDashboard) refreshDashboard();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update hotel details.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-[13px] text-gray-500">Loading assigned hotel...</div>;
    }

    if (!assigned || !hotel) {
        return (
            <div className="p-8 max-w-2xl mx-auto">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-bold text-gray-900">No Property Assigned Yet</h2>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Ask your Administrator or Operations Staff to assign a retreat property to your account.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-8 max-w-6xl w-full mx-auto space-y-6">
            {toastMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium">
                    {toastMsg}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">My Hotel</h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        View and manage information about your assigned hotel.
                    </p>
                </div>

                {!editing && (
                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="px-4 py-2 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[12px] font-semibold rounded-xl cursor-pointer self-start"
                    >
                        Edit Details
                    </button>
                )}
            </div>

            {editing ? (
                /* Edit Hotel Details Form */
                <form
                    onSubmit={handleSave}
                    className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-5"
                >
                    <div className="flex items-center justify-between border-b border-[#ece3df] pb-3">
                        <h2 className="text-base font-bold text-[#4a1516]">Edit Hotel Details</h2>
                        <span className="text-[11px] font-bold text-emerald-700">
                            STATUS: {hotel.is_active ? 'Active' : 'Inactive'}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Hotel Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Hotel Category
                            </label>
                            <select
                                value={form.star_rating}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, star_rating: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] bg-white border border-[#e6dcd8] rounded-xl"
                            >
                                {[3, 4, 5].map((s) => (
                                    <option key={s} value={s}>
                                        {s}-Star Hotel
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                            Description
                        </label>
                        <textarea
                            rows="3"
                            value={form.description}
                            onChange={(e) =>
                                setForm((p) => ({ ...p, description: e.target.value }))
                            }
                            className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Primary Phone
                            </label>
                            <input
                                type="text"
                                value={form.contact_phone}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, contact_phone: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={form.contact_email}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, contact_email: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Full Address
                            </label>
                            <input
                                type="text"
                                value={form.address}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, address: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Map Coordinates / URL
                            </label>
                            <input
                                type="text"
                                placeholder="10.0384° N, 77.0396° E"
                                value={form.map_coordinates}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, map_coordinates: e.target.value }))
                                }
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                            Facilities &amp; Amenities (comma-separated)
                        </label>
                        <input
                            type="text"
                            value={form.amenitiesText}
                            onChange={(e) =>
                                setForm((p) => ({ ...p, amenitiesText: e.target.value }))
                            }
                            className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                        />
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                            Hero Media Banner (Recommended: 1920x600px, Max 5MB)
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
                            className="text-[12px] text-gray-600"
                        />
                    </div>

                    <div className="pt-3 border-t border-[#ece3df] flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="px-4 py-2 rounded-xl text-[13px] font-semibold text-gray-600 bg-gray-100 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            ) : (
                /* Read-only Property Overview (Matches Figma My Hotel View) */
                <div className="space-y-6">
                    {/* Hero Banner Card */}
                    <div className="bg-white border border-[#e8ded9] rounded-2xl overflow-hidden">
                        <div className="h-56 bg-[#4a0e10] relative">
                            {hotel.cover_image_url && (
                                <img
                                    src={hotel.cover_image_url}
                                    alt={hotel.name}
                                    className="w-full h-full object-cover opacity-85"
                                />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end p-6">
                                <div className="text-white">
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600">
                                        {hotel.is_active ? 'ACTIVE' : 'INACTIVE'}
                                    </span>
                                    <h2 className="text-2xl font-bold mt-2">{hotel.name}</h2>
                                    <p className="text-[13px] text-white/85">{hotel.location}</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2 space-y-4">
                                <div>
                                    <h3 className="text-[14px] font-bold text-[#4a1516]">
                                        About the Hotel
                                    </h3>
                                    <p className="text-[13px] text-gray-600 mt-1.5 leading-relaxed">
                                        {hotel.description || 'No description added yet.'}
                                    </p>
                                </div>

                                <div>
                                    <h3 className="text-[14px] font-bold text-[#4a1516] mb-2">
                                        Facilities &amp; Amenities
                                    </h3>
                                    <div className="flex flex-wrap gap-2">
                                        {(hotel.amenities || []).map((am) => (
                                            <span
                                                key={am}
                                                className="px-3 py-1 rounded-lg bg-[#f7f2ef] text-[#5a1c1d] text-[12px] font-semibold"
                                            >
                                                {am}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-[#faf7f5] border border-[#ece3df] rounded-2xl p-5 space-y-3 text-[12px]">
                                <div>
                                    <p className="text-[10px] font-bold uppercase text-gray-400">
                                        Primary Contact
                                    </p>
                                    <p className="font-bold text-gray-900 mt-0.5">
                                        {hotel.contact_phone || '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase text-gray-400">
                                        Email Address
                                    </p>
                                    <p className="font-bold text-gray-900 mt-0.5">
                                        {hotel.contact_email || '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase text-gray-400">
                                        Full Address
                                    </p>
                                    <p className="font-semibold text-gray-800 mt-0.5">
                                        {hotel.address || hotel.location}
                                    </p>
                                </div>
                                <div className="pt-2 border-t border-[#e8ded9] grid grid-cols-2 gap-2">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase text-gray-400">
                                            Total Types
                                        </p>
                                        <p className="text-base font-bold text-[#5a1c1d]">
                                            {hotel.total_room_types}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold uppercase text-gray-400">
                                            Total Inventory
                                        </p>
                                        <p className="text-base font-bold text-[#5a1c1d]">
                                            {hotel.total_physical_rooms}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HotelMyHotel;