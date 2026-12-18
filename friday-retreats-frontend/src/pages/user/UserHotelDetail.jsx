import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';

const UserHotelDetail = () => {
    const { slugOrId } = useParams();
    const navigate = useNavigate();

    const [hotel, setHotel] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadHotel = async () => {
            setLoading(true);
            try {
                const res = await axios.get(
                    `http://127.0.0.1:8000/api/hotels/public/hotels/${slugOrId}/`
                );
                setHotel(res.data);
            } catch (err) {
                console.error('Failed to load hotel detail:', err);
            } finally {
                setLoading(false);
            }
        };
        loadHotel();
    }, [slugOrId]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Loading property details...
            </div>
        );
    }

    if (!hotel) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Property not found.
            </div>
        );
    }

    const activeRooms = (hotel.room_types || []).filter((rt) => rt.is_active);

    return (
        <div className="min-h-screen bg-[#faf7f5] pb-16">
            <div className="bg-white border-b border-[#ece3df] px-6 py-3.5">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-[13px]">
                    <button
                        type="button"
                        onClick={() => navigate('/hotels')}
                        className="font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                    >
                        ← Back to Hotels
                    </button>
                    <span className="text-gray-500">{hotel.location}</span>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
                {/* Property Header Card */}
                <div className="bg-white border border-[#e8ded9] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-6 h-72 lg:h-auto bg-[#f4e6e6]">
                        {hotel.cover_image_url && (
                            <img
                                src={hotel.cover_image_url}
                                alt={hotel.name}
                                className="w-full h-full object-cover"
                            />
                        )}
                    </div>

                    <div className="lg:col-span-6 p-6 md:p-8 flex flex-col justify-between space-y-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                                    {'★'.repeat(hotel.star_rating || 4)} Resort
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                                    {hotel.available_today} Rooms Open Today
                                </span>
                            </div>

                            <h1 className="text-2xl md:text-3xl font-bold text-[#2b1112] mt-2">
                                {hotel.name}
                            </h1>
                            <p className="text-[13px] text-gray-500 mt-0.5">
                                {hotel.address || hotel.location}
                            </p>
                            <p className="text-[13px] text-gray-600 mt-4 leading-relaxed">
                                {hotel.description || hotel.tagline}
                            </p>
                        </div>

                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400 mb-2">
                                Property Amenities
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {(hotel.amenities || []).map((am) => (
                                    <span
                                        key={am}
                                        className="px-3 py-1 rounded-lg bg-[#faf7f5] border border-[#ece3df] text-[12px] font-medium text-gray-700"
                                    >
                                        {am}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Available Room Categories */}
                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-[#2b1112]">
                        Available Room Categories ({activeRooms.length})
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {activeRooms.map((room) => (
                            <div
                                key={room.id}
                                className="bg-white border border-[#e8ded9] rounded-2xl overflow-hidden flex flex-col justify-between"
                            >
                                <div>
                                    <div className="h-44 bg-[#f4e6e6] relative">
                                        {room.image_url ? (
                                            <img
                                                src={room.image_url}
                                                alt={room.name}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[#5a1c1d]/50">
                                                {room.room_category}
                                            </div>
                                        )}
                                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                                            {room.available_today} Open Today
                                        </span>
                                    </div>

                                    <div className="p-5">
                                        <h3 className="text-[16px] font-bold text-gray-900">
                                            {room.name}
                                        </h3>
                                        <p className="text-[12px] text-gray-500 mt-1">
                                            {room.bed_type} • {room.room_size_sqft} sq ft • Max{' '}
                                            {room.max_adults} Adults
                                        </p>
                                        {room.description && (
                                            <p className="text-[12px] text-gray-600 mt-2 line-clamp-2">
                                                {room.description}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="px-5 py-3.5 bg-[#fdfbf9] border-t border-[#ece3df] flex items-center justify-between">
                                    <div>
                                        <p className="text-[9px] font-bold uppercase text-gray-400">
                                            PER NIGHT
                                        </p>
                                        <p className="text-base font-bold text-[#5a1c1d]">
                                            ₹{Number(room.base_price).toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/retreats')}
                                        className="px-3.5 py-1.5 rounded-lg bg-[#5a1c1d] text-white text-[12px] font-semibold cursor-pointer"
                                    >
                                        Explore Packages
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Curated Packages Hosted at This Hotel */}
                {hotel.packages?.length > 0 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-[#2b1112]">
                            Retreat Packages at {hotel.name}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {hotel.packages.map((pkg) => (
                                <div
                                    key={pkg.id}
                                    onClick={() => navigate(`/retreats/${pkg.slug || pkg.id}`)}
                                    className="bg-white border border-[#e8ded9] hover:border-[#5a1c1d] rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition"
                                >
                                    <div>
                                        <span className="text-[10px] font-bold uppercase text-[#5a1c1d]">
                                            {pkg.duration_days}D / {pkg.duration_nights}N
                                        </span>
                                        <h3 className="text-[16px] font-bold text-gray-900 mt-1">
                                            {pkg.title}
                                        </h3>
                                        <p className="text-[12px] text-gray-500 mt-1 line-clamp-2">
                                            {pkg.tagline}
                                        </p>
                                    </div>
                                    <div className="pt-4 mt-4 border-t border-[#f0e8e4] flex items-center justify-between">
                                        <span className="text-base font-bold text-[#5a1c1d]">
                                            ₹{Number(pkg.base_price).toLocaleString('en-IN')}
                                        </span>
                                        <span className="text-[12px] font-bold text-[#5a1c1d]">
                                            View Retreat →
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UserHotelDetail;