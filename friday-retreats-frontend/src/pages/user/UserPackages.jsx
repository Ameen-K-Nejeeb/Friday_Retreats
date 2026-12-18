import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';

const PUBLIC_PACKAGES_API = 'http://127.0.0.1:8000/api/hotels/public/packages/';

const UserPackages = () => {
    const navigate = useNavigate();
    const { token, user } = useSelector((state) => state.auth || {});

    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);

    // Sidebar Filters
    const [selectedDestinations, setSelectedDestinations] = useState([]);
    const [maxBudget, setMaxBudget] = useState(50000);
    const [durationFilter, setDurationFilter] = useState('ALL'); // ALL | WEEKEND | EXTENDED
    const [visibleCount, setVisibleCount] = useState(6);

    useEffect(() => {
        const fetchPackages = async () => {
            setLoading(true);
            try {
                const res = await axios.get(PUBLIC_PACKAGES_API);
                const list = Array.isArray(res.data)
                    ? res.data
                    : res.data?.results || [];
                setPackages(list);
                if (list.length > 0) {
                    const highest = Math.max(
                        ...list.map((p) => Number(p.base_price) || 0),
                        25000
                    );
                    setMaxBudget(highest);
                }
            } catch (err) {
                console.error('Failed to load packages:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchPackages();
    }, []);

    // Dynamic destination list from live hotels + defaults
    const destinations = useMemo(() => {
        const set = new Set();
        packages.forEach((p) => {
            if (p.hotel_location) set.add(p.hotel_location);
        });
        return Array.from(set);
    }, [packages]);

    const highestPrice = useMemo(() => {
        if (!packages.length) return 50000;
        return Math.max(...packages.map((p) => Number(p.base_price) || 0), 25000);
    }, [packages]);

    const toggleDestination = (dest) => {
        setSelectedDestinations((prev) =>
            prev.includes(dest) ? prev.filter((d) => d !== dest) : [...prev, dest]
        );
    };

    const resetFilters = () => {
        setSelectedDestinations([]);
        setMaxBudget(highestPrice);
        setDurationFilter('ALL');
    };

    const filteredPackages = useMemo(() => {
        return packages.filter((pkg) => {
            if (
                selectedDestinations.length > 0 &&
                !selectedDestinations.includes(pkg.hotel_location)
            ) {
                return false;
            }
            if (Number(pkg.base_price || 0) > maxBudget) {
                return false;
            }
            const days = Number(pkg.duration_days) || 3;
            if (durationFilter === 'WEEKEND' && (days < 2 || days > 3)) return false;
            if (durationFilter === 'EXTENDED' && days < 4) return false;
            return true;
        });
    }, [packages, selectedDestinations, maxBudget, durationFilter]);

    const shownPackages = filteredPackages.slice(0, visibleCount);

    return (
        <div className="min-h-screen bg-[#faf7f5] text-gray-900 flex flex-col justify-between">
            {/* Top Navbar */}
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

            {/* Main Content */}
            <main className="max-w-7xl w-full mx-auto px-6 py-10 flex-1">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Sidebar: Filter Packages */}
                    <aside className="lg:col-span-3 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-6">
                        <h2 className="text-base font-bold text-[#4a1516]">Filter Packages</h2>

                        {/* Destination */}
                        <div className="space-y-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Destination
                            </p>
                            {destinations.length === 0 ? (
                                <p className="text-[12px] text-gray-400">All destinations</p>
                            ) : (
                                destinations.map((dest) => (
                                    <label
                                        key={dest}
                                        className="flex items-center gap-2.5 text-[13px] text-gray-700 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedDestinations.includes(dest)}
                                            onChange={() => toggleDestination(dest)}
                                            className="w-4 h-4 rounded accent-[#5a1c1d]"
                                        />
                                        <span>{dest}</span>
                                    </label>
                                ))
                            )}
                        </div>

                        {/* Budget */}
                        <div className="space-y-2 pt-3 border-t border-[#f0e8e4]">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Max Package Budget
                            </p>
                            <input
                                type="range"
                                min="2000"
                                max={highestPrice}
                                step="500"
                                value={maxBudget}
                                onChange={(e) => setMaxBudget(Number(e.target.value))}
                                className="w-full accent-[#5a1c1d] cursor-pointer"
                            />
                            <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500">
                                <span>₹2,000</span>
                                <span className="text-[#5a1c1d]">
                                    Up to ₹{Number(maxBudget).toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>

                        {/* Duration */}
                        <div className="space-y-2.5 pt-3 border-t border-[#f0e8e4]">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                Duration
                            </p>
                            {[
                                { key: 'WEEKEND', label: 'Weekend (2–3 days)' },
                                { key: 'EXTENDED', label: 'Extended (4–7 days)' },
                            ].map((opt) => (
                                <label
                                    key={opt.key}
                                    className="flex items-center gap-2.5 text-[13px] text-gray-700 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={durationFilter === opt.key}
                                        onChange={() =>
                                            setDurationFilter((prev) =>
                                                prev === opt.key ? 'ALL' : opt.key
                                            )
                                        }
                                        className="w-4 h-4 rounded accent-[#5a1c1d]"
                                    />
                                    <span>{opt.label}</span>
                                </label>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={resetFilters}
                            className="w-full py-2.5 rounded-xl border border-[#8e292c] text-[#5a1c1d] hover:bg-[#fdf6f6] text-[12px] font-semibold transition cursor-pointer"
                        >
                            Reset Filters
                        </button>
                    </aside>

                    {/* Right 9 Columns: Curated Escapes Grid */}
                    <section className="lg:col-span-9 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                            <div>
                                <h1 className="text-3xl font-bold text-[#4a1516] tracking-tight">
                                    Curated Escapes
                                </h1>
                                <p className="text-[13px] text-gray-500 mt-1">
                                    Discover our meticulously planned heritage retreats.
                                </p>
                            </div>
                            <span className="text-[12px] font-semibold text-gray-500">
                                Showing {shownPackages.length} of {filteredPackages.length} packages
                            </span>
                        </div>

                        {loading ? (
                            <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center text-[13px] text-gray-500">
                                Loading curated escapes...
                            </div>
                        ) : shownPackages.length === 0 ? (
                            <div className="bg-white border border-[#e8ded9] rounded-2xl p-12 text-center space-y-2">
                                <h3 className="text-base font-bold text-gray-900">
                                    No retreat packages match your filters
                                </h3>
                                <p className="text-[13px] text-gray-500">
                                    Try clearing your destination or budget filters to view all escapes.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {shownPackages.map((pkg) => (
                                    <div
                                        key={pkg.id}
                                        onClick={() =>
                                            navigate(`/retreats/${pkg.slug || pkg.id}`)
                                        }
                                        className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs transition cursor-pointer group"
                                    >
                                        <div>
                                            {/* Top Image */}
                                            <div className="h-52 bg-[#f4e6e6] relative overflow-hidden">
                                                {pkg.cover_image_url ? (
                                                    <img
                                                        src={pkg.cover_image_url}
                                                        alt={pkg.title}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#5a1c1d]/50">
                                                        {pkg.category_label}
                                                    </div>
                                                )}

                                                {pkg.fr_coins_reward > 0 && (
                                                    <span className="absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-[#6e1f21]/90 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs">
                                                        <span>✦</span>
                                                        <span>FR Club Benefit</span>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Card Body */}
                                            <div className="p-5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="text-[17px] font-bold text-gray-900 leading-snug">
                                                        {pkg.title}
                                                    </h3>
                                                    <span className="text-[12px] font-bold text-gray-800 shrink-0 flex items-center gap-1">
                                                        <span className="text-amber-500">★</span>
                                                        <span>4.8</span>
                                                    </span>
                                                </div>

                                                <p className="text-[11px] font-semibold text-[#5a1c1d] mt-1">
                                                    {pkg.hotel_name} • {pkg.hotel_location} ({pkg.duration_days}D/{pkg.duration_nights}N)
                                                </p>

                                                <p className="text-[12px] text-gray-500 mt-2 line-clamp-3 leading-relaxed">
                                                    {pkg.tagline || pkg.description}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Footer Price + Arrow */}
                                        <div className="px-5 py-4 border-t border-[#f0e8e4] flex items-center justify-between">
                                            <div>
                                                <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                                                    FROM
                                                </p>
                                                <p className="text-lg font-bold text-[#6e1f21]">
                                                    ₹{Number(pkg.base_price).toLocaleString('en-IN')}
                                                </p>
                                            </div>

                                            <span className="text-[#5a1c1d] font-bold text-lg group-hover:translate-x-1 transition">
                                                →
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {visibleCount < filteredPackages.length && (
                            <div className="pt-4 flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => setVisibleCount((c) => c + 6)}
                                    className="px-6 py-2.5 rounded-xl border border-[#8e292c] text-[#5a1c1d] hover:bg-[#fdf6f6] text-[12px] font-semibold transition cursor-pointer"
                                >
                                    Load More Packages
                                </button>
                            </div>
                        )}
                    </section>
                </div>
            </main>

            {/* Footer */}
            <footer className="bg-[#4a0e10] text-white/80 py-10 px-6 mt-12">
                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between gap-6 text-[12px]">
                    <div>
                        <p className="text-base font-bold text-white">Friday Retreats</p>
                        <p className="text-white/60 mt-1">Heritage Modernist Hospitality.</p>
                    </div>
                    <div className="flex gap-8">
                        <Link to="/retreats" className="hover:text-white">
                            Packages
                        </Link>
                        <Link to="/hotels" className="hover:text-white">
                            Hotels
                        </Link>
                        <Link to="/login" className="hover:text-white">
                            Account
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default UserPackages;