import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';

const PUBLIC_API_BASE = 'http://127.0.0.1:8000/api/hotels/public';

const formatReadableDate = (isoStr) => {
    if (!isoStr) return '';
    const dt = new Date(`${isoStr}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return isoStr;
    return dt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const addDaysISO = (isoStr, days) => {
    const dt = new Date(`${isoStr}T00:00:00`);
    dt.setDate(dt.getDate() + days);
    return dt.toISOString().split('T')[0];
};

const DEFAULT_ADDONS = [
    {
        id: 'jeep-safari',
        title: '4x4 Highland Jeep Safari to Sunrise Point',
        badge: 'Included with Package',
        description:
            'Complimentary morning expedition with designated mountain chauffeur, safety gear & permits',
        price: 0,
        perPerson: false,
    },
    {
        id: 'tea-walk',
        title: 'Private Tea Estate Walk & Cardamom Tasting',
        badge: 'Included with Package',
        description:
            'Certified estate naturalist accompaniment with artisanal tea tasting & harvest demo',
        price: 0,
        perPerson: false,
    },
    {
        id: 'sunset-bbq',
        title: 'Sunset Campfire & Traditional BBQ Dinner',
        badge: 'Recommended Add-on',
        description:
            'Starlit fireside grill with live Kerala folk music performance & fresh clay-oven kebabs',
        price: 2250,
        perPerson: true,
    },
];

const RetreatStayCustomizer = () => {
    const { slugOrId } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth || {});

    const fallbackCheckIn = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + 10);
        return d.toISOString().split('T')[0];
    }, []);

    const [pkg, setPkg] = useState(null);
    const [loading, setLoading] = useState(true);

    const [checkIn, setCheckIn] = useState(
        searchParams.get('check_in') || fallbackCheckIn
    );
    const [checkOut, setCheckOut] = useState(
        searchParams.get('check_out') || addDaysISO(fallbackCheckIn, 3)
    );
    const [adults, setAdults] = useState(Number(searchParams.get('adults')) || 2);
    const [roomsCount, setRoomsCount] = useState(Number(searchParams.get('rooms')) || 1);
    const [editingSearch, setEditingSearch] = useState(false);

    const [selectedRoomId, setSelectedRoomId] = useState('');
    const [selectedMealCode, setSelectedMealCode] = useState('');
    const [selectedAddons, setSelectedAddons] = useState(['jeep-safari', 'tea-walk']);

    useEffect(() => {
        const loadPackage = async () => {
            setLoading(true);
            try {
                let data = null;
                try {
                    const res = await axios.get(`${PUBLIC_API_BASE}/packages/${slugOrId}/`);
                    data = res.data;
                } catch (publicErr) {
                    if (token && /^\d+$/.test(String(slugOrId))) {
                        const adminRes = await axios.get(
                            `http://127.0.0.1:8000/api/hotels/packages/${slugOrId}/`,
                            { headers: { Authorization: `Bearer ${token}` } }
                        );
                        data = adminRes.data;
                    } else {
                        throw publicErr;
                    }
                }

                setPkg(data);

                if (!searchParams.get('check_out')) {
                    setCheckOut(addDaysISO(checkIn, Number(data.duration_nights) || 3));
                }

                if (data.default_room_type) {
                    setSelectedRoomId(String(data.default_room_type));
                } else if (data.hotel_rooms?.length > 0) {
                    setSelectedRoomId(String(data.hotel_rooms[0].id));
                }

                const defaultMeal =
                    data.meal_plans?.find((m) => m.is_default) || data.meal_plans?.[0];
                if (defaultMeal) {
                    setSelectedMealCode(defaultMeal.code);
                }
            } catch (err) {
                console.error('Failed to load stay customizer:', err);
            } finally {
                setLoading(false);
            }
        };

        loadPackage();
    }, [slugOrId, token]);

    const nightsCount = useMemo(() => {
        const start = new Date(`${checkIn}T00:00:00`);
        const end = new Date(`${checkOut}T00:00:00`);
        const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
        return diff > 0 ? diff : Number(pkg?.duration_nights) || 3;
    }, [checkIn, checkOut, pkg]);

    const handleApplySearchEdit = (e) => {
        e.preventDefault();
        setSearchParams({
            check_in: checkIn,
            check_out: checkOut,
            adults: String(adults),
            rooms: String(roomsCount),
        });
        setEditingSearch(false);
    };

    const toggleAddon = (addon) => {
        if (addon.price === 0) return;
        setSelectedAddons((prev) =>
            prev.includes(addon.id)
                ? prev.filter((id) => id !== addon.id)
                : [...prev, addon.id]
        );
    };

    const homeRoute = token ? '/home' : '/';

    if (loading) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Loading available rooms and experiences...
            </div>
        );
    }

    if (!pkg) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Package not found.
            </div>
        );
    }

    const rooms = pkg.hotel_rooms || [];
    const selectedRoom =
        rooms.find((r) => String(r.id) === String(selectedRoomId)) || rooms[0];
    const activeMeal =
        pkg.meal_plans?.find((m) => m.code === selectedMealCode) || pkg.meal_plans?.[0];

    const roomSubtotal = selectedRoom
        ? Number(selectedRoom.base_price || 0) * nightsCount * roomsCount
        : Number(pkg.base_price || 0);

    const mealSubtotal = activeMeal
        ? Number(activeMeal.price_per_person_per_night || 0) * adults * nightsCount
        : 0;

    const addonsSubtotal = DEFAULT_ADDONS.filter((a) => selectedAddons.includes(a.id)).reduce(
        (sum, a) => sum + (a.perPerson ? a.price * adults : a.price),
        0
    );

    const experiencesAndMealsTotal = mealSubtotal + addonsSubtotal;
    const taxesAndFees = Math.round((roomSubtotal + experiencesAndMealsTotal) * 0.08);
    const grandTotal = roomSubtotal + experiencesAndMealsTotal + taxesAndFees;

    const handleContinueToBooking = () => {
        if (!token) {
            navigate('/login');
            return;
        }
        const checkoutParams = new URLSearchParams({
            package_id: String(pkg.id),
            room_type_id: selectedRoom ? String(selectedRoom.id) : '',
            meal_code: activeMeal ? activeMeal.code : '',
            check_in: checkIn,
            check_out: checkOut,
            adults: String(adults),
            rooms: String(roomsCount),
            total: String(grandTotal),
        });
        navigate(`/packages/${pkg.slug || pkg.id}/checkout?${checkoutParams.toString()}`);
    };

    return (
        <div className="min-h-screen bg-[#faf7f5] text-gray-900 flex flex-col justify-between">
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to={homeRoute} className="text-xl font-bold tracking-tight text-[#5a1c1d]">
                        fr
                    </Link>

                    <nav className="hidden md:flex items-center space-x-7 text-[13px] font-medium text-gray-600">
                        <Link to={homeRoute} className="hover:text-[#5a1c1d] transition">
                            Explore
                        </Link>
                        <Link to="/hotels" className="hover:text-[#5a1c1d] transition">
                            Destinations
                        </Link>
                        <Link
                            to="/packages"
                            className="text-[#5a1c1d] font-semibold border-b-2 border-[#5a1c1d] py-1"
                        >
                            Packages
                        </Link>
                        <Link to="/hotels" className="hover:text-[#5a1c1d] transition">
                            Hotels
                        </Link>
                        <Link
                            to={token ? '/account/profile' : '/packages'}
                            className="hover:text-[#5a1c1d] transition"
                        >
                            FR Club
                        </Link>
                        <a href="#about" className="hover:text-[#5a1c1d] transition">
                            About
                        </a>
                        <a href="#contact" className="hover:text-[#5a1c1d] transition">
                            Contact
                        </a>
                    </nav>

                    <div className="flex items-center space-x-4">
                        {token ? (
                            <>
                                <Link
                                    to="/account"
                                    className="px-3.5 py-1.5 rounded-lg border border-[#e6dcd8] text-[12px] font-semibold text-gray-800"
                                >
                                    Account
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleContinueToBooking}
                                    className="px-4 py-1.5 rounded-lg bg-[#5a1c1d] text-white text-[12px] font-semibold cursor-pointer"
                                >
                                    Book Now
                                </button>
                            </>
                        ) : (
                            <Link
                                to="/login"
                                className="px-4 py-1.5 rounded-lg bg-[#5a1c1d] text-white text-[12px] font-semibold"
                            >
                                Login
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl w-full mx-auto px-6 py-8 space-y-8 flex-1">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-lg font-bold text-[#2b1112]">{pkg.title}</h1>
                        <p className="text-[12px] text-gray-500">
                            {pkg.hotel_name} • {pkg.hotel_location}
                        </p>
                    </div>

                    {!editingSearch ? (
                        <div className="flex flex-wrap items-center gap-3 text-[12px]">
                            <span className="px-3 py-1.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] font-semibold text-gray-800">
                                {formatReadableDate(checkIn)} – {formatReadableDate(checkOut)} (
                                {nightsCount} Nights)
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] font-semibold text-gray-800">
                                {adults} Adults
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] font-semibold text-gray-800">
                                {roomsCount} Room
                            </span>
                            <button
                                type="button"
                                onClick={() => setEditingSearch(true)}
                                className="px-3.5 py-1.5 rounded-xl border border-[#8e292c] text-[#5a1c1d] font-semibold hover:bg-[#fdf6f6] cursor-pointer"
                            >
                                Edit Search
                            </button>
                        </div>
                    ) : (
                        <form
                            onSubmit={handleApplySearchEdit}
                            className="flex flex-wrap items-center gap-2 text-[12px]"
                        >
                            <input
                                type="date"
                                value={checkIn}
                                onChange={(e) => setCheckIn(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#e6dcd8]"
                            />
                            <input
                                type="date"
                                min={checkIn}
                                value={checkOut}
                                onChange={(e) => setCheckOut(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#e6dcd8]"
                            />
                            <input
                                type="number"
                                min="1"
                                max="10"
                                value={adults}
                                onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                                className="w-16 px-2 py-1.5 rounded-lg border border-[#e6dcd8]"
                            />
                            <input
                                type="number"
                                min="1"
                                max="6"
                                value={roomsCount}
                                onChange={(e) =>
                                    setRoomsCount(Math.max(1, Number(e.target.value) || 1))
                                }
                                className="w-16 px-2 py-1.5 rounded-lg border border-[#e6dcd8]"
                            />
                            <button
                                type="submit"
                                className="px-3.5 py-1.5 rounded-lg bg-[#5a1c1d] text-white font-semibold cursor-pointer"
                            >
                                Update
                            </button>
                        </form>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-8 space-y-8">
                        <section className="space-y-4">
                            <h2 className="text-lg font-bold text-[#2b1112]">Available Stays</h2>

                            {rooms.length === 0 ? (
                                <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 text-[13px] text-gray-500">
                                    Standard package stay included at {pkg.hotel_name}.
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {rooms.map((room, idx) => {
                                        const isSelected =
                                            selectedRoom && String(selectedRoom.id) === String(room.id);
                                        const roomTotal =
                                            Number(room.base_price || 0) * nightsCount * roomsCount;

                                        return (
                                            <div
                                                key={room.id}
                                                className={`bg-white rounded-2xl overflow-hidden border-2 transition grid grid-cols-1 md:grid-cols-12 ${
                                                    isSelected
                                                        ? 'border-[#5a1c1d] shadow-xs'
                                                        : 'border-[#e8ded9]'
                                                }`}
                                            >
                                                <div className="md:col-span-4 h-48 md:h-auto bg-[#f4e6e6] relative">
                                                    {room.image_url || pkg.cover_image_url ? (
                                                        <img
                                                            src={room.image_url || pkg.cover_image_url}
                                                            alt={room.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-xs text-[#5a1c1d]/50 font-semibold">
                                                            {room.name}
                                                        </div>
                                                    )}
                                                    {idx === 0 && (
                                                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-black/75 text-white text-[10px] font-bold uppercase">
                                                            Recommended
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="md:col-span-8 p-5 flex flex-col justify-between space-y-4">
                                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <h3 className="text-[16px] font-bold text-gray-900">
                                                                    {room.name}
                                                                </h3>
                                                                <span className="text-[12px] font-bold text-amber-600">
                                                                    ★ 4.{8 - (idx % 2)}
                                                                </span>
                                                            </div>
                                                            <p className="text-[12px] text-gray-500 mt-1">
                                                                {room.room_category} • {room.max_adults} Guests •{' '}
                                                                {room.bed_type} • {room.room_size_sqft || 340} sq ft
                                                            </p>
                                                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                                                                {(room.amenities || ['Free Wi-Fi', 'Breakfast Included'])
                                                                    .slice(0, 3)
                                                                    .map((am) => (
                                                                        <span
                                                                            key={am}
                                                                            className="px-2.5 py-0.5 rounded bg-[#faf7f5] border border-[#ece3df] text-[11px] text-gray-600"
                                                                        >
                                                                            {am}
                                                                        </span>
                                                                    ))}
                                                            </div>
                                                        </div>

                                                        <div className="text-left sm:text-right shrink-0">
                                                            <p className="text-lg font-bold text-[#5a1c1d]">
                                                                ₹{Number(room.base_price).toLocaleString('en-IN')}
                                                                <span className="text-[11px] font-normal text-gray-400">
                                                                    /night
                                                                </span>
                                                            </p>
                                                            <p className="text-[11px] text-gray-400 mt-0.5">
                                                                ₹{roomTotal.toLocaleString('en-IN')} total
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="pt-3 border-t border-[#f0e8e4] flex items-center justify-between">
                                                        <span className="text-[11px] text-emerald-700 font-semibold">
                                                            Free cancellation • {room.available_today} rooms open
                                                        </span>

                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedRoomId(String(room.id))}
                                                            className={`px-4 py-2 rounded-xl text-[12px] font-semibold transition cursor-pointer ${
                                                                isSelected
                                                                    ? 'bg-[#5a1c1d] text-white'
                                                                    : 'bg-[#f4e6e6] hover:bg-[#5a1c1d] text-[#5a1c1d] hover:text-white'
                                                            }`}
                                                        >
                                                            {isSelected ? '✓ Selected' : 'Select Room'}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-6">
                            <div>
                                <h2 className="text-lg font-bold text-[#2b1112]">
                                    Enhance Your Stay
                                </h2>
                                <p className="text-[12px] text-gray-500 mt-0.5">
                                    Select dining plans and exclusive mountain retreat experiences.
                                </p>
                            </div>

                            {pkg.meal_plans?.length > 0 && (
                                <div className="space-y-3">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                        Meal Preferences
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {pkg.meal_plans.map((mp) => {
                                            const active = activeMeal?.code === mp.code;
                                            const extraCost =
                                                Number(mp.price_per_person_per_night || 0) *
                                                adults *
                                                nightsCount;

                                            return (
                                                <div
                                                    key={mp.code}
                                                    onClick={() => setSelectedMealCode(mp.code)}
                                                    className={`p-4 rounded-xl border-2 cursor-pointer transition flex items-start justify-between gap-3 ${
                                                        active
                                                            ? 'border-[#5a1c1d] bg-[#fdf6f6]'
                                                            : 'border-[#ece3df] bg-[#faf7f5]'
                                                    }`}
                                                >
                                                    <div>
                                                        <p className="text-[13px] font-bold text-gray-900">
                                                            {mp.label}
                                                        </p>
                                                        <p className="text-[11px] text-gray-500 mt-1">
                                                            {mp.description}
                                                        </p>
                                                    </div>
                                                    <span className="text-[12px] font-bold text-[#5a1c1d] shrink-0">
                                                        {extraCost === 0
                                                            ? 'Included'
                                                            : `+ ₹${extraCost.toLocaleString('en-IN')}`}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="space-y-3 pt-2 border-t border-[#f0e8e4]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                    Package Experiences &amp; Add-ons
                                </p>
                                <div className="space-y-3">
                                    {DEFAULT_ADDONS.map((addon) => {
                                        const checked = selectedAddons.includes(addon.id);
                                        return (
                                            <div
                                                key={addon.id}
                                                onClick={() => toggleAddon(addon)}
                                                className={`p-4 rounded-xl border transition flex items-start justify-between gap-4 ${
                                                    addon.price > 0 ? 'cursor-pointer' : ''
                                                } ${
                                                    checked
                                                        ? 'border-[#d9b2b3] bg-[#fdf9f9]'
                                                        : 'border-[#ece3df] bg-white'
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        readOnly
                                                        className="mt-1 w-4 h-4 accent-[#5a1c1d]"
                                                    />
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <p className="text-[13px] font-bold text-gray-900">
                                                                {addon.title}
                                                            </p>
                                                            <span
                                                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                    addon.price === 0
                                                                        ? 'bg-emerald-50 text-emerald-700'
                                                                        : 'bg-amber-50 text-amber-800'
                                                                }`}
                                                            >
                                                                {addon.badge}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-gray-500 mt-1">
                                                            {addon.description}
                                                        </p>
                                                    </div>
                                                </div>

                                                <span className="text-[12px] font-bold text-[#5a1c1d] shrink-0">
                                                    {addon.price === 0
                                                        ? 'Free / Included'
                                                        : `+ ₹${addon.price.toLocaleString('en-IN')} / person`}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>
                    </div>

                    <aside className="lg:col-span-4 space-y-4 sticky top-20">
                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 shadow-2xs space-y-5">
                            <h2 className="text-[12px] font-bold uppercase tracking-wider text-gray-400">
                                Your Stay Summary
                            </h2>

                            <div className="space-y-2.5 text-[12px] border-b border-[#f0e8e4] pb-4">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Property:</span>
                                    <span className="font-bold text-gray-900">{pkg.hotel_name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Dates:</span>
                                    <span className="font-semibold text-gray-800">
                                        {formatReadableDate(checkIn)} – {formatReadableDate(checkOut)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Selected Room:</span>
                                    <span className="font-semibold text-gray-800">
                                        {selectedRoom?.name || 'Standard Retreat Room'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Meal Plan:</span>
                                    <span className="font-semibold text-gray-800">
                                        {activeMeal?.label || 'Included'}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-2.5 text-[12px]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                    Price Breakdown
                                </p>

                                <div className="flex justify-between text-gray-700">
                                    <span>
                                        {selectedRoom?.name || 'Retreat Stay'} ({nightsCount} Nights,{' '}
                                        {roomsCount} Room)
                                    </span>
                                    <span className="font-semibold">
                                        ₹{roomSubtotal.toLocaleString('en-IN')}
                                    </span>
                                </div>

                                <div className="flex justify-between text-gray-700">
                                    <span>Meals &amp; Curated Experiences</span>
                                    <span className="font-semibold">
                                        ₹{experiencesAndMealsTotal.toLocaleString('en-IN')}
                                    </span>
                                </div>

                                <div className="flex justify-between text-gray-500">
                                    <span>Taxes &amp; Fees</span>
                                    <span>₹{taxesAndFees.toLocaleString('en-IN')}</span>
                                </div>

                                <div className="pt-3 border-t border-[#ece3df] flex items-baseline justify-between">
                                    <div>
                                        <p className="text-[14px] font-bold text-gray-900">Total</p>
                                        <p className="text-[10px] text-gray-400">
                                            Includes all taxes and charges
                                        </p>
                                    </div>
                                    <p className="text-xl font-bold text-[#5a1c1d]">
                                        ₹{grandTotal.toLocaleString('en-IN')}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleContinueToBooking}
                                className="w-full py-3 rounded-xl bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold transition cursor-pointer"
                            >
                                Continue to Booking
                            </button>
                        </div>

                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-5 space-y-2 text-[12px]">
                            <p className="font-bold text-gray-900">Why book with Friday Retreats?</p>
                            <ul className="space-y-1.5 text-gray-600">
                                <li>✓ Best price guarantee on our properties</li>
                                <li>✓ 24/7 premium customer support</li>
                                <li>✓ Exclusive Heritage Modernist experiences</li>
                            </ul>
                        </div>
                    </aside>
                </div>
            </main>

            <footer id="about" className="bg-[#5a1c1d] text-white/85 py-10 px-6 mt-12">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between gap-4 text-[12px]">
                    <p>
                        &copy; {new Date().getFullYear()} Friday Retreats. A Heritage Modernist
                        Experience.
                    </p>
                    <div id="contact" className="flex gap-6">
                        <span>About Us</span>
                        <span>Privacy Policy</span>
                        <span>Terms of Service</span>
                        <span>Contact Support</span>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default RetreatStayCustomizer;