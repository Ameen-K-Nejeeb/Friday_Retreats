import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

const API_BASE = 'http://127.0.0.1:8000/api/hotels';

const AdminHotelDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { token, role } = useSelector((state) => state.auth);

    const baseRoute = location.pathname.startsWith('/staff') ? '/staff' : '/admin';

    const [hotel, setHotel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    // Filters
    const [searchRoom, setSearchRoom] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [availabilityFilter, setAvailabilityFilter] = useState('ALL');

    const fetchHotelDetail = useCallback(async () => {
        if (!token || !id) return;
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await axios.get(`${API_BASE}/${id}/`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setHotel(res.data);
        } catch (err) {
            setErrorMsg(
                err.response?.data?.error ||
                    err.response?.data?.detail ||
                    'Unable to load property details.'
            );
        } finally {
            setLoading(false);
        }
    }, [token, id]);

    useEffect(() => {
        fetchHotelDetail();
    }, [fetchHotelDetail]);

    const handleExportCSV = () => {
        if (!hotel) return;
        const headers = [
            'Room Type',
            'Category',
            'Status',
            'Rate Per Night (INR)',
            'Total Inventory',
            'Available Today',
            'Occupied Today',
            'Maintenance / Blocked',
        ];
        const rows = (hotel.room_types || []).map((rt) => [
            `"${rt.name}"`,
            rt.room_category || 'Standard',
            rt.is_active ? 'Active' : 'Inactive',
            rt.base_price,
            rt.total_rooms,
            rt.available_today ?? rt.total_rooms,
            rt.booked_today ?? 0,
            rt.blocked_today ?? 0,
        ]);

        const csvContent =
            'data:text/csv;charset=utf-8,' +
            [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csvContent));
        link.setAttribute('download', `${hotel.slug || 'hotel'}_rooms_availability.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const clearFilters = () => {
        setSearchRoom('');
        setStatusFilter('ALL');
        setAvailabilityFilter('ALL');
    };

    if (loading) {
        return (
            <div className="p-8 text-[13px] text-gray-500">
                Loading property rooms and live availability...
            </div>
        );
    }

    if (errorMsg || !hotel) {
        return (
            <div className="p-8 max-w-4xl mx-auto">
                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-[13px] text-red-700">
                    {errorMsg || 'Property not found.'}
                </div>
            </div>
        );
    }

    const roomTypes = hotel.room_types || [];

    const filteredRooms = roomTypes.filter((rt) => {
        const matchesSearch = rt.name.toLowerCase().includes(searchRoom.trim().toLowerCase());
        const matchesStatus =
            statusFilter === 'ALL'
                ? true
                : statusFilter === 'ACTIVE'
                ? rt.is_active
                : !rt.is_active;

        const avail = rt.available_today ?? 0;
        const maint = rt.blocked_today ?? 0;
        let matchesAvail = true;
        if (availabilityFilter === 'AVAILABLE') matchesAvail = avail > 0;
        else if (availabilityFilter === 'SOLD_OUT') matchesAvail = avail === 0;
        else if (availabilityFilter === 'MAINTENANCE') matchesAvail = maint > 0;

        return matchesSearch && matchesStatus && matchesAvail;
    });

    const totalTypesCount = roomTypes.length;
    const totalRoomsCount = hotel.total_physical_rooms ?? 0;
    const availableTodayCount = hotel.available_today ?? 0;
    const occupiedTodayCount = hotel.booked_today ?? 0;
    const maintenanceTodayCount = hotel.blocked_today ?? 0;

    return (
        <div className="p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-[13px] font-medium">
                <button
                    type="button"
                    onClick={() => navigate(`${baseRoute}/hotels`)}
                    className="text-gray-500 hover:text-[#5a1c1d] transition cursor-pointer"
                >
                    Hotels
                </button>
                <span className="text-gray-400">&gt;</span>
                <span className="text-gray-500">{hotel.name}</span>
                <span className="text-gray-400">&gt;</span>
                <span className="font-bold text-gray-900">Property Team &amp; Settings</span>
            </nav>

            {/* Title & Top Right Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#2b1112] tracking-tight">
                        {hotel.name}
                    </h1>
                    <p className="text-[13px] text-gray-500 mt-1">
                        Manage room types, inventory, availability, pricing, and room status.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={handleExportCSV}
                        className="px-4 py-2 bg-white hover:bg-[#faf7f5] text-gray-800 border border-[#e6dcd8] text-[13px] font-semibold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                        <svg
                            className="w-4 h-4 text-gray-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                        </svg>
                        <span>Export</span>
                    </button>

                    {role === 'ADMIN' && (
                        <button
                            type="button"
                            onClick={() => navigate('/admin/staff')}
                            className="px-4 py-2 bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold rounded-xl shadow-xs transition cursor-pointer"
                        >
                            + Invite Hotel Staff
                        </button>
                    )}
                </div>
            </div>

            {/* Property Details Summary Card */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 flex flex-col lg:flex-row gap-6">
                {/* Left Cover Thumbnail */}
                <div className="w-full lg:w-80 h-48 rounded-xl bg-[#f4e6e6] overflow-hidden shrink-0 border border-[#ece3df]">
                    {hotel.cover_image_url ? (
                        <img
                            src={hotel.cover_image_url}
                            alt={hotel.name}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#5a1c1d]/50 text-xs font-semibold">
                            No Cover Image
                        </div>
                    )}
                </div>

                {/* Right Property Meta + 5 KPI Columns */}
                <div className="flex-1 flex flex-col justify-between">
                    <div>
                        <p className="text-[12px] text-gray-500 flex items-center gap-1.5">
                            <svg
                                className="w-3.5 h-3.5 text-[#5a1c1d]"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                />
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                            </svg>
                            <span>{hotel.location}</span>
                        </p>

                        <h2 className="text-lg font-bold text-gray-900 mt-1">Property Details</h2>

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mt-2.5">
                            <span className="px-3 py-1 rounded-lg bg-[#faf7f5] border border-[#e6dcd8] text-[12px] font-medium text-gray-700">
                                Resort
                            </span>
                            <span className="px-3 py-1 rounded-lg bg-[#faf7f5] border border-[#e6dcd8] text-[12px] font-medium text-gray-700">
                                <span className="text-amber-500">★</span> {hotel.star_rating || 4}{' '}
                                Stars
                            </span>
                            <span
                                className={`px-3 py-1 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 ${
                                    hotel.is_active
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                                }`}
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                        hotel.is_active ? 'bg-emerald-600' : 'bg-gray-500'
                                    }`}
                                />
                                {hotel.is_active ? 'Active' : 'Inactive'}
                            </span>
                            {hotel.manager_name && (
                                <span className="px-3 py-1 rounded-lg bg-[#f4e6e6] text-[#5a1c1d] text-[12px] font-semibold">
                                    Manager: {hotel.manager_name}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* 5 KPI Stats Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-5 mt-5 border-t border-[#f0e8e4]">
                        <div>
                            <p className="text-[11px] font-medium text-gray-500">
                                Total Room Types
                            </p>
                            <p className="text-xl font-bold text-gray-900 mt-0.5">
                                {totalTypesCount}
                            </p>
                        </div>

                        <div className="sm:border-l sm:border-[#f0e8e4] sm:pl-4">
                            <p className="text-[11px] font-medium text-gray-500">Total Rooms</p>
                            <p className="text-xl font-bold text-gray-900 mt-0.5">
                                {totalRoomsCount}
                            </p>
                        </div>

                        <div className="sm:border-l sm:border-[#f0e8e4] sm:pl-4">
                            <p className="text-[11px] font-medium text-gray-500">Available Today</p>
                            <p className="text-xl font-bold text-[#b84a4d] mt-0.5">
                                {availableTodayCount}
                            </p>
                        </div>

                        <div className="sm:border-l sm:border-[#f0e8e4] sm:pl-4">
                            <p className="text-[11px] font-medium text-gray-500">Occupied</p>
                            <p className="text-xl font-bold text-gray-900 mt-0.5">
                                {occupiedTodayCount}
                            </p>
                        </div>

                        <div className="sm:border-l sm:border-[#f0e8e4] sm:pl-4">
                            <p className="text-[11px] font-medium text-gray-500">Maintenance</p>
                            <p className="text-xl font-bold text-[#8a6a6b] mt-0.5">
                                {maintenanceTodayCount}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                    <svg
                        className="w-4 h-4 text-gray-400 absolute left-3.5 top-2.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search room type..."
                        value={searchRoom}
                        onChange={(e) => setSearchRoom(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 text-[13px] bg-[#faf7f5] border border-[#e6dcd8] rounded-xl focus:outline-none focus:border-[#5a1c1d]"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-[12px] text-gray-500">Status:</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-3 py-1.5 text-[12px] font-medium bg-white border border-[#e6dcd8] rounded-xl"
                        >
                            <option value="ALL">All Statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="text-[12px] text-gray-500">Availability:</span>
                        <select
                            value={availabilityFilter}
                            onChange={(e) => setAvailabilityFilter(e.target.value)}
                            className="px-3 py-1.5 text-[12px] font-medium bg-white border border-[#e6dcd8] rounded-xl"
                        >
                            <option value="ALL">All Availability</option>
                            <option value="AVAILABLE">Has Open Rooms</option>
                            <option value="SOLD_OUT">Sold Out (0)</option>
                            <option value="MAINTENANCE">Has Maintenance Blocks</option>
                        </select>
                    </div>

                    {(searchRoom || statusFilter !== 'ALL' || availabilityFilter !== 'ALL') && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="text-[12px] font-semibold text-[#8e292c] hover:underline cursor-pointer"
                        >
                            × Clear Filters
                        </button>
                    )}
                </div>
            </div>

            {/* Room Category Cards Grid */}
            {filteredRooms.length === 0 ? (
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center">
                    <h3 className="text-base font-bold text-gray-900">No room types found</h3>
                    <p className="text-[13px] text-gray-500 mt-1">
                        {roomTypes.length === 0
                            ? 'The assigned Hotel Staff manager has not added any room categories for this property yet.'
                            : 'No room categories match your active filters.'}
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRooms.map((room) => {
                        const total = Math.max(1, room.total_rooms || 1);
                        const avail = room.available_today ?? 0;
                        const occupied = room.booked_today ?? 0;
                        const maint = room.blocked_today ?? 0;

                        const availPct = Math.min(100, Math.round((avail / total) * 100));
                        const occPct = Math.min(100 - availPct, Math.round((occupied / total) * 100));
                        const maintPct = Math.max(0, 100 - availPct - occPct);

                        return (
                            <div
                                key={room.id}
                                className={`bg-white border border-[#e8ded9] rounded-2xl overflow-hidden shadow-2xs transition ${
                                    !room.is_active ? 'opacity-75' : ''
                                }`}
                            >
                                {/* Room Image + Top Right Status Pill */}
                                <div className="h-44 bg-[#f4e6e6] relative overflow-hidden">
                                    {room.image_url ? (
                                        <img
                                            src={room.image_url}
                                            alt={room.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[#5a1c1d]/50 text-xs font-bold">
                                            {room.room_category || 'Room Category'}
                                        </div>
                                    )}

                                    <span
                                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-wider flex items-center gap-1.5 shadow-xs ${
                                            room.is_active
                                                ? 'bg-white/95 text-emerald-700'
                                                : 'bg-white/95 text-gray-500'
                                        }`}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                room.is_active ? 'bg-emerald-600' : 'bg-gray-400'
                                            }`}
                                        />
                                        {room.is_active ? 'ACTIVE' : 'INACTIVE'}
                                    </span>
                                </div>

                                {/* Card Body */}
                                <div className="p-5 space-y-4">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <h3 className="text-[17px] font-bold text-gray-900">
                                            {room.name}
                                        </h3>
                                        <p className="text-[15px] font-bold text-[#6e1f21] shrink-0">
                                            ₹{Number(room.base_price).toLocaleString('en-IN')}
                                            <span className="text-[11px] font-normal text-gray-400">
                                                {' '}
                                                /night
                                            </span>
                                        </p>
                                    </div>

                                    {/* Inventory Progress Bar */}
                                    <div>
                                        <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 mb-1.5">
                                            <span>Inventory: {room.total_rooms}</span>
                                            <span>{avail} Available</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-[#f0e8e4] overflow-hidden flex">
                                            {avail > 0 && (
                                                <div
                                                    style={{ width: `${availPct}%` }}
                                                    className="bg-[#e57373] h-full"
                                                    title={`Available: ${avail}`}
                                                />
                                            )}
                                            {occupied > 0 && (
                                                <div
                                                    style={{ width: `${occPct}%` }}
                                                    className="bg-[#4a1516] h-full"
                                                    title={`Occupied: ${occupied}`}
                                                />
                                            )}
                                            {maint > 0 && (
                                                <div
                                                    style={{ width: `${maintPct}%` }}
                                                    className="bg-[#9e8687] h-full"
                                                    title={`Maintenance: ${maint}`}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {/* Available / Occupied / Maintenance Breakdown */}
                                    <div className="pt-3 border-t border-[#f0e8e4] grid grid-cols-2 gap-y-2 text-[12px]">
                                        <div className="flex items-center justify-between pr-3">
                                            <span className="text-gray-500">Available</span>
                                            <span className="font-bold text-gray-900">{avail}</span>
                                        </div>
                                        <div className="flex items-center justify-between pl-3 border-l border-[#f0e8e4]">
                                            <span className="text-gray-500">Occupied</span>
                                            <span className="font-bold text-gray-900">
                                                {occupied}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between pr-3">
                                            <span className="text-gray-500">Maintenance</span>
                                            <span className="font-semibold text-[#8a6a6b]">
                                                {maint}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default AdminHotelDetail;