import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';

const PUBLIC_HOTELS_API = 'http://127.0.0.1:8000/api/hotels/public/hotels/';

const UserHotels = () => {
    const navigate = useNavigate();
    const { token, user } = useSelector((state) => state.auth || {});

    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(true);

    // Top Search Bar State
    const [destinationInput, setDestinationInput] = useState('');
    const [checkInDate, setCheckInDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() + 5);
        return d.toISOString().split('T')[0];
    });
    const [guestsCount, setGuestsCount] = useState(2);
    const [roomsCount, setRoomsCount] = useState(1);

    // Left Sidebar Filters
    const [maxPrice, setMaxPrice] = useState(25000);
    const [selectedStars, setSelectedStars] = useState([]); // e.g. [5, 4]
    const [sortBy, setSortBy] = useState('RECOMMENDED'); // RECOMMENDED | PRICE_LOW | PRICE_HIGH | RATING
    const [currentPage, setCurrentPage] = useState(1);
    const PAGE_SIZE = 6;

    const fetchHotels = async (searchQuery = '') => {
        setLoading(true);
        try {
            const res = await axios.get(PUBLIC_HOTELS_API, {
                params: searchQuery.trim() ? { search: searchQuery.trim() } : {},
            });
            const list = Array.isArray(res.data)
                ? res.data
                : res.data?.results || [];
            setHotels(list);
        } catch (err) {
            console.error('Failed to load hotels:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHotels();
    }, []);

    const getStartingNightlyRate = (hotel) => {
        const activeRooms = (hotel.room_types || []).filter((rt) => rt.is_active);
        if (!activeRooms.length) return 4200;
        return Math.min(...activeRooms.map((rt) => Number(rt.base_price) || 0));
    };

    const toggleStar = (star) => {
        setCurrentPage(1);
        setSelectedStars((prev) =>
            prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
        );
    };

    const filteredAndSortedHotels = useMemo(() => {
        const filtered = hotels.filter((hotel) => {
            const rate = getStartingNightlyRate(hotel);
            if (rate > maxPrice) return false;
            if (
                selectedStars.length > 0 &&
                !selectedStars.includes(Number(hotel.star_rating || 4))
            ) {
                return false;
            }
            return true;
        });

        const sorted = [...filtered];
        if (sortBy === 'PRICE_LOW') {
            sorted.sort((a, b) => getStartingNightlyRate(a) - getStartingNightlyRate(b));
        } else if (sortBy === 'PRICE_HIGH') {
            sorted.sort((a, b) => getStartingNightlyRate(b) - getStartingNightlyRate(a));
        } else if (sortBy === 'RATING') {
            sorted.sort((a, b) => (b.star_rating || 4) - (a.star_rating || 4));
        }
        return sorted;
    }, [hotels, maxPrice, selectedStars, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredAndSortedHotels.length / PAGE_SIZE));
    const paginatedHotels = filteredAndSortedHotels.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
    );

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setCurrentPage(1);
        fetchHotels(destinationInput);
    };

    return (
        <div className="min-h-screen bg-[#faf7f5] text-gray-900 flex flex-col justify-between">
            {/* Top Navbar */}

            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    {/* Brand Logo */}
                    <Link to={token ? '/home' : '/'} className="text-xl font-bold tracking-tight text-[#5a1c1d]">
                        Friday Retreats
                    </Link>

                    {/* Center Nav Links */}
                    <nav className="hidden md:flex items-center space-x-7 text-[13px] font-medium text-gray-600">
                        <Link to={token ? '/home' : '/'} className="hover:text-[#5a1c1d] transition">
                            Explore
                        </Link>
                        <Link to="/hotels" className="hover:text-[#5a1c1d] transition">
                            Destinations
                        </Link>
                        <Link to="/packages" className="hover:text-[#5a1c1d] transition">
                            Packages
                        </Link>
                        <Link
                            to="/hotels"
                            className="text-[#5a1c1d] font-semibold border-b-2 border-[#5a1c1d] py-1"
                        >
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

                    {/* Top-Right Auth Controls */}
                    <div className="flex items-center space-x-4">
                        {token ? (
                            <>
                                <Link
                                    to="/account"
                                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-700 hover:text-[#5a1c1d] transition"
                                >
                                    <svg
                                        className="w-4 h-4"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth="1.8"
                                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                        />
                                    </svg>
                                    <span>Account</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => navigate('/packages')}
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
                                    className="px-5 py-2 text-[13px] font-medium text-white bg-[#5a1c1d] hover:bg-[#451415] rounded transition"
                                >
                                    Register
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main className="max-w-7xl w-full mx-auto px-6 py-10 space-y-8 flex-1">
                {/* Hero Heading + Search Pill Bar */}
                <div className="space-y-5">
                    <div>
                        <h1 className="text-3xl font-bold text-[#2b1112] tracking-tight">
                            Stay Somewhere Special
                        </h1>
                        <p className="text-[13px] text-gray-500 mt-1">
                            Discover handpicked hotels, resorts and beautiful stays for your next escape.
                        </p>
                    </div>

                    <form
                        onSubmit={handleSearchSubmit}
                        className="bg-white border border-[#e8ded9] rounded-2xl p-3 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                    >
                        <div className="md:col-span-4 px-3 py-1.5 border-b md:border-b-0 md:border-r border-[#ece3df]">
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">
                                Destination
                            </label>
                            <input
                                type="text"
                                placeholder="Kerala, Munnar, Idukki..."
                                value={destinationInput}
                                onChange={(e) => setDestinationInput(e.target.value)}
                                className="w-full text-[13px] font-semibold text-gray-900 bg-transparent focus:outline-none mt-0.5"
                            />
                        </div>

                        <div className="md:col-span-3 px-3 py-1.5 border-b md:border-b-0 md:border-r border-[#ece3df]">
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">
                                Check-in Date
                            </label>
                            <input
                                type="date"
                                value={checkInDate}
                                onChange={(e) => setCheckInDate(e.target.value)}
                                className="w-full text-[13px] font-semibold text-gray-900 bg-transparent focus:outline-none mt-0.5"
                            />
                        </div>

                        <div className="md:col-span-3 px-3 py-1.5">
                            <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-400">
                                Guests &amp; Rooms
                            </label>
                            <div className="flex items-center gap-2 text-[13px] font-semibold text-gray-900 mt-0.5">
                                <input
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={guestsCount}
                                    onChange={(e) => setGuestsCount(Number(e.target.value) || 1)}
                                    className="w-10 bg-transparent border-b border-gray-300 text-center focus:outline-none"
                                />
                                <span>Guests,</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="8"
                                    value={roomsCount}
                                    onChange={(e) => setRoomsCount(Number(e.target.value) || 1)}
                                    className="w-10 bg-transparent border-b border-gray-300 text-center focus:outline-none"
                                />
                                <span>Room</span>
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                className="w-full py-3 rounded-xl bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold transition cursor-pointer"
                            >
                                Search Hotels
                            </button>
                        </div>
                    </form>
                </div>

                {/* Filters Sidebar + Stays Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Filters */}
                    <aside className="lg:col-span-3 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-6">
                        <div className="space-y-2">
                            <h3 className="text-[13px] font-bold text-gray-900">Price Range</h3>
                            <input
                                type="range"
                                min="1000"
                                max="25000"
                                step="500"
                                value={maxPrice}
                                onChange={(e) => {
                                    setCurrentPage(1);
                                    setMaxPrice(Number(e.target.value));
                                }}
                                className="w-full accent-[#5a1c1d] cursor-pointer"
                            />
                            <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                                <span>₹1,000</span>
                                <span className="font-semibold text-[#5a1c1d]">
                                    ₹{maxPrice.toLocaleString('en-IN')}+
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2.5 pt-4 border-t border-[#f0e8e4]">
                            <h3 className="text-[13px] font-bold text-gray-900">Star Rating</h3>
                            {[5, 4, 3].map((star) => (
                                <label
                                    key={star}
                                    className="flex items-center gap-2.5 text-[13px] cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedStars.includes(star)}
                                        onChange={() => toggleStar(star)}
                                        className="w-4 h-4 accent-[#5a1c1d]"
                                    />
                                    <span className="text-amber-500 tracking-tight">
                                        {'★'.repeat(star)}
                                    </span>
                                </label>
                            ))}
                        </div>

                        {(selectedStars.length > 0 || maxPrice < 25000 || destinationInput) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedStars([]);
                                    setMaxPrice(25000);
                                    setDestinationInput('');
                                    setCurrentPage(1);
                                    fetchHotels('');
                                }}
                                className="w-full py-2 rounded-xl border border-[#8e292c] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer"
                            >
                                Reset Filters
                            </button>
                        )}
                    </aside>

                    {/* Right Hotel Cards */}
                    <section className="lg:col-span-9 space-y-5">
                        <div className="flex items-center justify-between">
                            <p className="text-[13px] font-semibold text-gray-600">
                                {filteredAndSortedHotels.length} stays found
                            </p>

                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="px-3.5 py-2 rounded-xl bg-white border border-[#e6dcd8] text-[12px] font-semibold text-gray-700"
                            >
                                <option value="RECOMMENDED">Recommended</option>
                                <option value="PRICE_LOW">Price: Low to High</option>
                                <option value="PRICE_HIGH">Price: High to Low</option>
                                <option value="RATING">Star Rating</option>
                            </select>
                        </div>

                        {loading ? (
                            <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center text-[13px] text-gray-500">
                                Loading partner stays...
                            </div>
                        ) : paginatedHotels.length === 0 ? (
                            <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center text-[13px] text-gray-500">
                                No partner hotels match your selected filters.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {paginatedHotels.map((hotel) => {
                                    const startRate = getStartingNightlyRate(hotel);
                                    return (
                                        <div
                                            key={hotel.id}
                                            onClick={() =>
                                                navigate(`/hotels/${hotel.slug || hotel.id}`)
                                            }
                                            className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs transition cursor-pointer group"
                                        >
                                            <div>
                                                <div className="h-48 bg-[#f4e6e6] relative overflow-hidden">
                                                    {hotel.cover_image_url ? (
                                                        <img
                                                            src={hotel.cover_image_url}
                                                            alt={hotel.name}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#5a1c1d]/50">
                                                            {hotel.name}
                                                        </div>
                                                    )}

                                                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-amber-300 text-[#2b1112] text-[10px] font-bold">
                                                        ✦ FR Club Benefit
                                                    </span>
                                                </div>

                                                <div className="p-5">
                                                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                                        <span>📍 {hotel.location}</span>
                                                        <span className="text-gray-800 text-[12px]">
                                                            <span className="text-amber-500">★</span>{' '}
                                                            {hotel.star_rating || 4}.8
                                                        </span>
                                                    </div>

                                                    <h3 className="text-[17px] font-bold text-gray-900 mt-1">
                                                        {hotel.name}
                                                    </h3>

                                                    <p className="text-[12px] text-gray-500 mt-1.5 line-clamp-2">
                                                        {hotel.tagline || hotel.description}
                                                    </p>

                                                    {/* Amenities Pills */}
                                                    <div className="flex flex-wrap gap-1.5 mt-3">
                                                        {(hotel.amenities || [])
                                                            .slice(0, 3)
                                                            .map((am) => (
                                                                <span
                                                                    key={am}
                                                                    className="px-2 py-0.5 rounded bg-[#faf7f5] border border-[#ece3df] text-[10px] font-medium text-gray-600"
                                                                >
                                                                    {am}
                                                                </span>
                                                            ))}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="px-5 py-3.5 border-t border-[#f0e8e4] flex items-center justify-between">
                                                <div>
                                                    <p className="text-[9px] font-bold uppercase text-gray-400">
                                                        FROM
                                                    </p>
                                                    <p className="text-base font-bold text-[#6e1f21]">
                                                        ₹{startRate.toLocaleString('en-IN')}{' '}
                                                        <span className="text-[11px] font-normal text-gray-400">
                                                            / night
                                                        </span>
                                                    </p>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(
                                                            `/hotels/${hotel.slug || hotel.id}`
                                                        );
                                                    }}
                                                    className="px-4 py-1.5 rounded-lg bg-[#f5e7e6] hover:bg-[#5a1c1d] text-[#5a1c1d] hover:text-white text-[12px] font-semibold transition cursor-pointer"
                                                >
                                                    View
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="pt-4 flex items-center justify-center gap-2">
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                                    <button
                                        key={pg}
                                        type="button"
                                        onClick={() => setCurrentPage(pg)}
                                        className={`w-8 h-8 rounded-full text-[12px] font-bold cursor-pointer ${
                                            currentPage === pg
                                                ? 'bg-[#5a1c1d] text-white'
                                                : 'bg-white border border-[#e6dcd8] text-gray-700'
                                        }`}
                                    >
                                        {pg}
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            </main>

            {/* Footer */}
            <footer className="bg-[#5a1c1d] text-white/85 py-12 px-6 mt-12">
                <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-4 gap-8 text-[12px]">
                    <div>
                        <p className="text-base font-bold text-white">Friday Retreats</p>
                        <p className="text-white/70 mt-1.5">Heritage. Modern Hospitality.</p>
                    </div>
                    <div className="space-y-1.5">
                        <p className="font-bold uppercase text-[10px] tracking-wider text-white/60">
                            Company
                        </p>
                        <p>About Us</p>
                        <p>Sustainability</p>
                    </div>
                    <div className="space-y-1.5">
                        <p className="font-bold uppercase text-[10px] tracking-wider text-white/60">
                            Support
                        </p>
                        <p>Contact</p>
                        <p>Terms &amp; Privacy</p>
                    </div>
                    <div className="space-y-1.5">
                        <p className="font-bold uppercase text-[10px] tracking-wider text-white/60">
                            Explore
                        </p>
                        <Link to="/retreats" className="block hover:underline">
                            Retreat Packages
                        </Link>
                        <Link to="/hotels" className="block hover:underline">
                            Partner Hotels
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default UserHotels;