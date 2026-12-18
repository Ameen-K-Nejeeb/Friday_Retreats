import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useParams, useNavigate, Link } from 'react-router-dom';

const PUBLIC_API_BASE = 'http://127.0.0.1:8000/api/hotels/public';

const addDaysISO = (isoStr, days) => {
    const dt = new Date(`${isoStr}T00:00:00`);
    dt.setDate(dt.getDate() + days);
    return dt.toISOString().split('T')[0];
};

const UserPackageDetail = () => {
    const { slugOrId } = useParams();
    const navigate = useNavigate();
    const { token } = useSelector((state) => state.auth || {});

    const defaultCheckIn = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + 10);
        return d.toISOString().split('T')[0];
    }, []);

    const [pkg, setPkg] = useState(null);
    const [hotelDetails, setHotelDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');

    // Plan Your Stay state
    const [checkIn, setCheckIn] = useState(defaultCheckIn);
    const [checkOut, setCheckOut] = useState(() => addDaysISO(defaultCheckIn, 3));
    const [adults, setAdults] = useState(2);
    const [roomsCount, setRoomsCount] = useState(1);

    // Lightbox gallery modal
    const [galleryModalOpen, setGalleryModalOpen] = useState(false);
    const [activePhotoIndex, setActivePhotoIndex] = useState(0);

    useEffect(() => {
        const fetchPackageAndHotel = async () => {
            if (!slugOrId) return;
            setLoading(true);
            setErrorMsg('');
            try {
                const res = await axios.get(`${PUBLIC_API_BASE}/packages/${slugOrId}/`);
                const data = res.data;
                setPkg(data);

                const nights = Number(data.duration_nights) || 3;
                setCheckOut(addDaysISO(defaultCheckIn, nights));

                // Fetch linked partner hotel details so hotel card & amenities display fully
                if (data.hotel) {
                    try {
                        const hotelRes = await axios.get(
                            `${PUBLIC_API_BASE}/hotels/${data.hotel}/`
                        );
                        setHotelDetails(hotelRes.data);
                    } catch {
                        setHotelDetails(null);
                    }
                }
            } catch (err) {
                setErrorMsg(
                    err.response?.data?.detail ||
                        err.response?.data?.error ||
                        'This retreat package is currently unavailable.'
                );
            } finally {
                setLoading(false);
            }
        };

        fetchPackageAndHotel();
    }, [slugOrId, defaultCheckIn]);

    // All photos for hero collage + lightbox
    const allPhotos = useMemo(() => {
        if (!pkg) return [];
        const items = [];
        const seen = new Set();

        if (pkg.cover_image_url) {
            items.push({
                url: pkg.cover_image_url,
                caption: pkg.title || 'Package Overview',
            });
            seen.add(pkg.cover_image_url);
        }

        (pkg.gallery || []).forEach((g, idx) => {
            if (g.image_url && !seen.has(g.image_url)) {
                items.push({
                    url: g.image_url,
                    caption: g.caption || `${pkg.title} — Photo ${idx + 1}`,
                });
                seen.add(g.image_url);
            }
        });

        (pkg.hotel_rooms || []).forEach((rm) => {
            if (rm.image_url && !seen.has(rm.image_url)) {
                items.push({
                    url: rm.image_url,
                    caption: rm.name,
                });
                seen.add(rm.image_url);
            }
        });

        if (hotelDetails?.cover_image_url && !seen.has(hotelDetails.cover_image_url)) {
            items.push({
                url: hotelDetails.cover_image_url,
                caption: hotelDetails.name,
            });
            seen.add(hotelDetails.cover_image_url);
        }

        return items;
    }, [pkg, hotelDetails]);

    // Distinct gallery photos only (so cover image never repeats in Detailed Itinerary)
    const galleryPhotos = useMemo(() => {
        if (!pkg) return [];
        const seen = new Set();
        return (pkg.gallery || [])
            .filter((g) => {
                if (!g.image_url || seen.has(g.image_url)) return false;
                if (pkg.cover_image_url && g.image_url === pkg.cover_image_url) return false;
                seen.add(g.image_url);
                return true;
            })
            .map((g, idx) => ({
                url: g.image_url,
                caption: g.caption || `Day ${idx + 1} Experience`,
            }));
    }, [pkg]);

    const handleCheckInChange = (val) => {
        setCheckIn(val);
        if (pkg && val) {
            setCheckOut(addDaysISO(val, Number(pkg.duration_nights) || 1));
        }
    };

    const handleCheckAvailability = (e) => {
        if (e) e.preventDefault();
        if (!pkg) return;
        const params = new URLSearchParams({
            check_in: checkIn,
            check_out: checkOut,
            adults: String(adults),
            rooms: String(roomsCount),
        });
        navigate(`/packages/${pkg.slug || pkg.id}/customize?${params.toString()}`);
    };

    const homeRoute = token ? '/home' : '/';

    if (loading) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Loading retreat package details...
            </div>
        );
    }

    if (errorMsg || !pkg) {
        return (
            <div className="min-h-screen bg-[#faf7f5] p-8 flex items-center justify-center">
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-8 max-w-md text-center space-y-3">
                    <h2 className="text-lg font-bold text-[#4a1516]">Retreat Package Unavailable</h2>
                    <p className="text-[13px] text-gray-500">{errorMsg}</p>
                    <button
                        type="button"
                        onClick={() => navigate('/packages')}
                        className="px-4 py-2 rounded-xl bg-[#5a1c1d] text-white text-[12px] font-semibold cursor-pointer"
                    >
                        Back to Packages
                    </button>
                </div>
            </div>
        );
    }

    const nights = Number(pkg.duration_nights) || 1;
    const days = Number(pkg.duration_days) || nights + 1;
    const defaultMeal =
        pkg.meal_plans?.find((m) => m.is_default) || pkg.meal_plans?.[0] || null;
    const mainPhoto = allPhotos[0];
    const sidePhoto1 = allPhotos[1];
    const sidePhoto2 = allPhotos[2];
    const photoCountLabel = Math.max(allPhotos.length, 1);

    return (
        <div className="min-h-screen bg-[#faf7f5] text-gray-900 flex flex-col justify-between">
            {/* Top Storefront Navbar */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to={homeRoute} className="text-xl font-bold tracking-tight text-[#5a1c1d]">
                        Friday Retreats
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
                                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-700 hover:text-[#5a1c1d] transition"
                                >
                                    <span>Account</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleCheckAvailability}
                                    className="px-5 py-2 text-[13px] font-medium text-white bg-[#5a1c1d] hover:bg-[#451415] rounded transition cursor-pointer"
                                >
                                    Book Now
                                </button>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="text-[13px] font-medium text-gray-700 hover:text-[#5a1c1d] transition"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/register"
                                    className="px-5 py-2 text-[13px] font-medium text-white bg-[#5a1c1d] hover:bg-[#451415] rounded-full transition"
                                >
                                    Join Now
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl w-full mx-auto px-6 pt-6 pb-20 space-y-12 flex-1">
                {/* Breadcrumb */}
                <nav className="flex items-center gap-2 text-[12px] text-gray-500">
                    <Link to={homeRoute} className="hover:text-[#5a1c1d]">
                        Home
                    </Link>
                    <span>/</span>
                    <Link to="/packages" className="hover:text-[#5a1c1d]">
                        Packages
                    </Link>
                    <span>/</span>
                    <span className="font-semibold text-gray-900">{pkg.title}</span>
                </nav>

                {/* Hero Split Section */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left 5 Columns: Badges, Title, Rating/Price, Plan Your Stay */}
                    <div className="lg:col-span-5 space-y-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5e7e6] text-[#6e1f21] text-[11px] font-bold">
                                <span>◷</span>
                                <span>
                                    {days} Days / {nights} Nights
                                </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5e7e6] text-[#6e1f21] text-[11px] font-bold">
                                <span>✦</span>
                                <span>FR Club Benefit</span>
                            </span>
                        </div>

                        <div>
                            <h1 className="text-3xl md:text-[36px] font-bold text-[#2b1112] leading-tight tracking-tight">
                                {pkg.title}
                            </h1>
                            <p className="text-[14px] text-gray-600 mt-3 leading-relaxed">
                                {pkg.description ||
                                    pkg.tagline ||
                                    `Curated ${days}-day escape at ${pkg.hotel_name} in ${pkg.hotel_location}.`}
                            </p>
                        </div>

                        {/* Rating & Starting Price */}
                        <div className="flex items-center gap-6 py-3.5 border-y border-[#ece3df]">
                            <div className="flex items-center gap-1.5">
                                <span className="text-[#8e292c] text-sm">★</span>
                                <span className="text-[15px] font-bold text-gray-900">4.8</span>
                                <span className="text-[12px] text-gray-400">(124 Reviews)</span>
                            </div>

                            <div className="h-7 w-px bg-[#e6dcd8]" />

                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                    STARTING FROM
                                </p>
                                <p className="text-xl font-bold text-[#6e1f21]">
                                    ₹{Number(pkg.base_price || 0).toLocaleString('en-IN')}{' '}
                                    <span className="text-[12px] font-normal text-gray-500">
                                        / person
                                    </span>
                                </p>
                            </div>
                        </div>

                        {/* Plan Your Stay Card */}
                        <form
                            onSubmit={handleCheckAvailability}
                            className="bg-white border border-[#e3c7c6] rounded-2xl p-5 shadow-2xs space-y-4"
                        >
                            <h2 className="text-[16px] font-bold text-[#2b1112] text-center">
                                Plan Your Stay
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                                        Check-in
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={checkIn}
                                        onChange={(e) => handleCheckInChange(e.target.value)}
                                        className="w-full px-2.5 py-2 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[12px] font-medium text-gray-800 focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                                        Check-out
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        min={checkIn}
                                        value={checkOut}
                                        onChange={(e) => setCheckOut(e.target.value)}
                                        className="w-full px-2.5 py-2 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[12px] font-medium text-gray-800 focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                                        Guests &amp; Rooms
                                    </label>
                                    <div className="px-2.5 py-1.5 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[11px] font-semibold text-gray-800 flex flex-col justify-center">
                                        <div className="flex items-center justify-between">
                                            <span>Adults:</span>
                                            <input
                                                type="number"
                                                min="1"
                                                max={pkg.max_guests || 8}
                                                value={adults}
                                                onChange={(e) =>
                                                    setAdults(Math.max(1, Number(e.target.value) || 1))
                                                }
                                                className="w-10 bg-transparent text-right font-bold focus:outline-none"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between mt-0.5">
                                            <span>Rooms:</span>
                                            <input
                                                type="number"
                                                min="1"
                                                max="10"
                                                value={roomsCount}
                                                onChange={(e) =>
                                                    setRoomsCount(
                                                        Math.max(1, Number(e.target.value) || 1)
                                                    )
                                                }
                                                className="w-10 bg-transparent text-right font-bold focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 rounded-xl bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold transition cursor-pointer"
                            >
                                Check Availability
                            </button>
                        </form>
                    </div>

                    {/* Right 7 Columns: Collage + Earn FR Coins */}
                    <div className="lg:col-span-7 space-y-4">
                        <div
                            onClick={() => {
                                setActivePhotoIndex(0);
                                setGalleryModalOpen(true);
                            }}
                            className="h-72 sm:h-80 rounded-2xl bg-[#f4e6e6] overflow-hidden relative cursor-pointer group border border-[#e8ded9]"
                        >
                            {mainPhoto ? (
                                <img
                                    src={mainPhoto.url}
                                    alt={mainPhoto.caption}
                                    className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                                    No package photos uploaded yet
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setActivePhotoIndex(0);
                                    setGalleryModalOpen(true);
                                }}
                                className="absolute top-3.5 right-3.5 px-3 py-1.5 rounded-lg bg-black/75 hover:bg-black text-white text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                            >
                                <span>⊞</span>
                                <span>View all {photoCountLabel} photos</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {[sidePhoto1, sidePhoto2].map((photo, idx) => {
                                const fallbackLabel =
                                    idx === 0
                                        ? pkg.room_type_name || 'Heritage Cottage Suite'
                                        : 'Private Tea Tasting';
                                return (
                                    <div
                                        key={idx}
                                        onClick={() => {
                                            setActivePhotoIndex(photo ? idx + 1 : 0);
                                            setGalleryModalOpen(true);
                                        }}
                                        className="h-40 rounded-2xl bg-[#f4e6e6] overflow-hidden relative cursor-pointer group border border-[#e8ded9]"
                                    >
                                        {photo ? (
                                            <img
                                                src={photo.url}
                                                alt={photo.caption}
                                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs text-[#5a1c1d]/50 font-semibold">
                                                {fallbackLabel}
                                            </div>
                                        )}
                                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                                            <p className="text-white text-[12px] font-semibold">
                                                {photo?.caption || fallbackLabel}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="bg-[#fdf6f4] border border-[#f2ded9] rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="w-9 h-9 rounded-full bg-[#f5ded9] text-[#6e1f21] font-bold text-xs flex items-center justify-center shrink-0">
                                    FR
                                </div>
                                <div>
                                    <p className="text-[13px] font-bold text-[#2b1112]">
                                        Earn FR Coins
                                    </p>
                                    <p className="text-[12px] text-gray-600">
                                        Get {pkg.fr_coins_reward || 250}x points on this heritage package
                                    </p>
                                </div>
                            </div>
                            <Link
                                to={token ? '/account/profile' : '/register'}
                                className="text-[12px] font-bold text-[#6e1f21] hover:underline shrink-0"
                            >
                                Learn More →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Partner Hotel Section (Included Stay Property) */}
                <section className="bg-white border border-[#e8ded9] rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-4 h-48 rounded-xl bg-[#f4e6e6] overflow-hidden">
                        {hotelDetails?.cover_image_url || pkg.cover_image_url ? (
                            <img
                                src={hotelDetails?.cover_image_url || pkg.cover_image_url}
                                alt={pkg.hotel_name}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#5a1c1d]/50">
                                {pkg.hotel_name}
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5a1c1d]">
                                    Included Partner Stay
                                </span>
                                <h2 className="text-xl font-bold text-[#2b1112] mt-0.5">
                                    {hotelDetails?.name || pkg.hotel_name}
                                </h2>
                                <p className="text-[12px] text-gray-500">
                                    📍 {hotelDetails?.address || hotelDetails?.location || pkg.hotel_location}
                                    {hotelDetails?.star_rating ? ` • ${'★'.repeat(hotelDetails.star_rating)}` : ''}
                                </p>
                            </div>

                            <Link
                                to={`/hotels/${hotelDetails?.slug || pkg.hotel}`}
                                className="px-4 py-2 rounded-xl border border-[#8e292c] text-[#5a1c1d] hover:bg-[#fdf6f6] text-[12px] font-semibold transition"
                            >
                                Explore Hotel →
                            </Link>
                        </div>

                        {(hotelDetails?.description || hotelDetails?.tagline) && (
                            <p className="text-[13px] text-gray-600 leading-relaxed line-clamp-2">
                                {hotelDetails.description || hotelDetails.tagline}
                            </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {pkg.room_type_name && (
                                <span className="px-2.5 py-1 rounded-lg bg-[#f5e7e6] text-[#5a1c1d] text-[11px] font-semibold">
                                    Default Stay: {pkg.room_type_name}
                                </span>
                            )}
                            {(hotelDetails?.amenities || []).slice(0, 5).map((am) => (
                                <span
                                    key={am}
                                    className="px-2.5 py-1 rounded-lg bg-[#faf7f5] border border-[#ece3df] text-[11px] text-gray-700"
                                >
                                    {am}
                                </span>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Detailed Itinerary Timeline */}
                <div className="max-w-3xl space-y-6">
                    <h2 className="text-2xl font-bold text-[#2b1112] pb-3 border-b border-[#e8ded9]">
                        Detailed Itinerary
                    </h2>

                    {(pkg.itinerary || []).length === 0 ? (
                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 text-[13px] text-gray-500">
                            No day-by-day itinerary has been published for this package yet.
                        </div>
                    ) : (
                        <div className="relative pl-7 space-y-8 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[#e6dcd8]">
                            {pkg.itinerary.map((day, idx) => {
                                const dayPhoto = galleryPhotos[idx] || null;
                                const galleryIdx = dayPhoto
                                    ? allPhotos.findIndex((p) => p.url === dayPhoto.url)
                                    : -1;

                                return (
                                    <div key={day.day_number || idx} className="relative">
                                        <span className="w-5 h-5 rounded-full bg-white border-2 border-[#6e1f21] flex items-center justify-center absolute -left-7 top-1">
                                            <span className="w-2 h-2 rounded-full bg-[#6e1f21]" />
                                        </span>

                                        <div className="bg-white border border-[#e8ded9] rounded-2xl p-5 space-y-3">
                                            <h3 className="text-[16px] font-bold text-[#2b1112]">
                                                Day {day.day_number}: {day.title}
                                            </h3>

                                            {day.description && (
                                                <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-line">
                                                    {day.description}
                                                </p>
                                            )}

                                            {day.activities?.length > 0 && (
                                                <div className="pt-1">
                                                    <p className="text-[12px] font-semibold text-gray-700 mb-1.5">
                                                        Sports &amp; Activities:
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {day.activities.map((act, aIdx) => (
                                                            <span
                                                                key={aIdx}
                                                                className="px-2.5 py-1 rounded-lg bg-[#faf7f5] border border-[#ece3df] text-[12px] text-gray-700 font-medium"
                                                            >
                                                                {act}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {defaultMeal && (
                                                <div className="pt-1 text-[12px] text-gray-600">
                                                    <span className="font-semibold text-gray-800">
                                                        Meals:
                                                    </span>{' '}
                                                    {defaultMeal.label}
                                                    {defaultMeal.description
                                                        ? ` (${defaultMeal.description})`
                                                        : ''}
                                                </div>
                                            )}

                                            {/* {dayPhoto && (
                                                <div className="pt-2">
                                                    <img
                                                        src={dayPhoto.url}
                                                        alt={day.title}
                                                        onClick={() => {
                                                            if (galleryIdx >= 0) {
                                                                setActivePhotoIndex(galleryIdx);
                                                                setGalleryModalOpen(true);
                                                            }
                                                        }}
                                                        className="w-44 h-28 object-cover rounded-xl border border-[#e6dcd8] cursor-pointer hover:opacity-95 transition"
                                                    />
                                                </div>
                                            )} */}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer id="about" className="bg-[#5a1c1d] text-white/85 py-12 px-6">
                <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-[12px]">
                    <div>
                        <p className="text-base font-bold text-white">Friday Retreats</p>
                        <p className="text-white/60 mt-1.5">
                            &copy; {new Date().getFullYear()} Friday Retreats. A Heritage Modernist
                            Experience.
                        </p>
                    </div>
                    <div className="space-y-1.5">
                        <p className="font-bold uppercase text-[10px] tracking-wider text-white/60">
                            Company
                        </p>
                        <p>About Us</p>
                        <p>Sustainability</p>
                        <p>Press Office</p>
                    </div>
                    <div id="contact" className="space-y-1.5">
                        <p className="font-bold uppercase text-[10px] tracking-wider text-white/60">
                            Legal &amp; Support
                        </p>
                        <p>Privacy Policy</p>
                        <p>Terms of Service</p>
                        <p>Contact Support</p>
                    </div>
                </div>
            </footer>

            {/* Lightbox Photo Modal */}
            {galleryModalOpen && allPhotos.length > 0 && (
                <div
                    onClick={() => setGalleryModalOpen(false)}
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl"
                    >
                        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
                            <span className="text-[13px] font-bold text-gray-900">
                                {allPhotos[activePhotoIndex]?.caption} ({activePhotoIndex + 1} /{' '}
                                {allPhotos.length})
                            </span>
                            <button
                                type="button"
                                onClick={() => setGalleryModalOpen(false)}
                                className="text-xl font-bold text-gray-500 hover:text-gray-900 cursor-pointer"
                            >
                                ×
                            </button>
                        </div>

                        <div className="bg-black flex items-center justify-center max-h-[65vh] overflow-hidden">
                            <img
                                src={allPhotos[activePhotoIndex]?.url}
                                alt={allPhotos[activePhotoIndex]?.caption}
                                className="max-h-[65vh] w-full object-contain"
                            />
                        </div>

                        <div className="p-4 bg-[#faf7f5] flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() =>
                                    setActivePhotoIndex(
                                        (prev) => (prev - 1 + allPhotos.length) % allPhotos.length
                                    )
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-white border border-gray-300 text-[12px] font-semibold cursor-pointer"
                            >
                                ← Previous
                            </button>

                            <div className="flex gap-2 overflow-x-auto max-w-md py-1">
                                {allPhotos.map((p, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => setActivePhotoIndex(i)}
                                        className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                                            activePhotoIndex === i
                                                ? 'border-[#5a1c1d]'
                                                : 'border-transparent opacity-60'
                                        }`}
                                    >
                                        <img
                                            src={p.url}
                                            alt=""
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={() =>
                                    setActivePhotoIndex((prev) => (prev + 1) % allPhotos.length)
                                }
                                className="px-3.5 py-1.5 rounded-lg bg-white border border-gray-300 text-[12px] font-semibold cursor-pointer"
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserPackageDetail;