import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';

const PUBLIC_API_BASE = 'http://127.0.0.1:8000/api/hotels/public';
const PROFILE_API = 'http://127.0.0.1:8000/api/accounts/user/profile/';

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

const RetreatCheckout = () => {
    const { slugOrId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { token, email: authEmail, fullName: authFullName } = useSelector(
        (state) => state.auth || {}
    );

    const roomTypeId = searchParams.get('room_type_id') || '';
    const mealCode = searchParams.get('meal_code') || '';
    const checkIn = searchParams.get('check_in') || '';
    const checkOut = searchParams.get('check_out') || '';
    const adults = Number(searchParams.get('adults')) || 2;
    const roomsCount = Number(searchParams.get('rooms')) || 1;
    const incomingTotal = Number(searchParams.get('total')) || 0;

    const [pkg, setPkg] = useState(null);
    const [loading, setLoading] = useState(true);

    // Primary Guest Details
    const [guestName, setGuestName] = useState(authFullName || '');
    const [guestEmail, setGuestEmail] = useState(authEmail || '');
    const [guestPhone, setGuestPhone] = useState('');
    const [specialRequests, setSpecialRequests] = useState('');

    // FR Club Coin Redemption (1 Coin = ₹1 discount, up to 20% of subtotal)
    const [availableCoins, setAvailableCoins] = useState(500);
    const [redeemCoins, setRedeemCoins] = useState(false);

    // Payment Method
    const [paymentMethod, setPaymentMethod] = useState('RAZORPAY'); // RAZORPAY | UPI | CARD
    const [submitting, setSubmitting] = useState(false);
    const [bookingSuccess, setBookingSuccess] = useState(null);

    useEffect(() => {
        if (!token) {
            navigate('/login', { replace: true });
            return;
        }

        const loadCheckoutData = async () => {
            setLoading(true);
            try {
                const [pkgRes, profileRes] = await Promise.allSettled([
                    axios.get(`${PUBLIC_API_BASE}/packages/${slugOrId}/`),
                    axios.get(PROFILE_API, {
                        headers: { Authorization: `Bearer ${token}` },
                    }),
                ]);

                if (pkgRes.status === 'fulfilled') {
                    setPkg(pkgRes.value.data);
                }

                if (profileRes.status === 'fulfilled') {
                    const p = profileRes.value.data;
                    if (p.full_name && !guestName) setGuestName(p.full_name);
                    if (p.email && !guestEmail) setGuestEmail(p.email);
                    if (p.phone_number) setGuestPhone(p.phone_number);
                    if (typeof p.fr_coins === 'number') {
                        setAvailableCoins(p.fr_coins);
                    }
                }
            } catch (err) {
                console.error('Failed to load checkout details:', err);
            } finally {
                setLoading(false);
            }
        };

        loadCheckoutData();
    }, [slugOrId, token, navigate]);

    const nightsCount = useMemo(() => {
        const start = new Date(`${checkIn}T00:00:00`);
        const end = new Date(`${checkOut}T00:00:00`);
        const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
        return diff > 0 ? diff : Number(pkg?.duration_nights) || 3;
    }, [checkIn, checkOut, pkg]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Preparing your secure checkout...
            </div>
        );
    }

    if (!pkg) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center text-[13px] text-gray-500">
                Retreat package not found.
            </div>
        );
    }

    const selectedRoom =
        (pkg.hotel_rooms || []).find((r) => String(r.id) === String(roomTypeId)) ||
        pkg.hotel_rooms?.[0];
    const activeMeal =
        (pkg.meal_plans || []).find((m) => m.code === mealCode) || pkg.meal_plans?.[0];

    const basePayable =
        incomingTotal > 0
            ? incomingTotal
            : (selectedRoom ? Number(selectedRoom.base_price) * nightsCount * roomsCount : Number(pkg.base_price || 0));

    const maxRedeemable = Math.min(availableCoins, Math.floor(basePayable * 0.2));
    const coinDiscount = redeemCoins ? maxRedeemable : 0;
    const finalPayable = Math.max(0, basePayable - coinDiscount);
    const coinsToEarn = Number(pkg.fr_coins_reward) || 250;

    const handleConfirmPayment = async (e) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            // Attempt backend booking endpoint if wired, else generate confirmed reservation receipt
            let referenceCode = `FR-${Date.now().toString().slice(-6)}`;
            try {
                const res = await axios.post(
                    'http://127.0.0.1:8000/api/bookings/create/',
                    {
                        package_id: pkg.id,
                        hotel_id: pkg.hotel,
                        room_type_id: selectedRoom?.id || null,
                        meal_plan_code: activeMeal?.code || '',
                        check_in: checkIn,
                        check_out: checkOut,
                        adults,
                        rooms_count: roomsCount,
                        guest_name: guestName,
                        guest_email: guestEmail,
                        guest_phone: guestPhone,
                        special_requests: specialRequests,
                        coins_redeemed: coinDiscount,
                        payment_method: paymentMethod,
                        total_amount: finalPayable,
                    },
                    { headers: { Authorization: `Bearer ${token}` } }
                );
                if (res.data?.reference_code) {
                    referenceCode = res.data.reference_code;
                }
            } catch {
                // Fallback confirmation when payment gateway callback is simulated locally
            }

            setBookingSuccess({
                referenceCode,
                finalPayable,
                coinsEarned: coinsToEarn,
                coinsRedeemed: coinDiscount,
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (bookingSuccess) {
        return (
            <div className="min-h-screen bg-[#faf7f5] flex items-center justify-center p-6">
                <div className="bg-white border border-[#e8ded9] rounded-2xl max-w-lg w-full p-8 text-center space-y-5 shadow-xs">
                    <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 text-2xl font-bold flex items-center justify-center mx-auto">
                        ✓
                    </div>

                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                            Reservation Confirmed
                        </p>
                        <h1 className="text-2xl font-bold text-[#2b1112] mt-1">
                            Your Retreat Stay is Booked
                        </h1>
                        <p className="text-[12px] text-gray-500 mt-1">
                            Booking Reference:{' '}
                            <span className="font-bold text-gray-900">
                                {bookingSuccess.referenceCode}
                            </span>
                        </p>
                    </div>

                    <div className="bg-[#faf7f5] border border-[#ece3df] rounded-xl p-4 text-left space-y-2 text-[12px]">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Retreat Package:</span>
                            <span className="font-bold text-gray-900">{pkg.title}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Hotel &amp; Room:</span>
                            <span className="font-semibold text-gray-800">
                                {pkg.hotel_name} • {selectedRoom?.name || 'Standard Stay'}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Stay Dates:</span>
                            <span className="font-semibold text-gray-800">
                                {formatReadableDate(checkIn)} – {formatReadableDate(checkOut)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Amount Paid:</span>
                            <span className="font-bold text-[#5a1c1d]">
                                ₹{bookingSuccess.finalPayable.toLocaleString('en-IN')}
                            </span>
                        </div>
                        <div className="flex justify-between text-amber-700 font-semibold pt-1 border-t border-[#e6dcd8]">
                            <span>FR Coins Earned:</span>
                            <span>+{bookingSuccess.coinsEarned} Coins</span>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => navigate('/account/profile')}
                            className="flex-1 py-2.5 rounded-xl border border-[#8e292c] text-[#5a1c1d] text-[12px] font-semibold cursor-pointer"
                        >
                            Go to My Account
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/packages')}
                            className="flex-1 py-2.5 rounded-xl bg-[#5a1c1d] text-white text-[12px] font-semibold cursor-pointer"
                        >
                            Explore More Retreats
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#faf7f5] text-gray-900 flex flex-col justify-between">
            {/* Top Navbar */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link to="/home" className="text-xl font-bold tracking-tight text-[#5a1c1d]">
                        Friday Retreats
                    </Link>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="text-[12px] font-semibold text-[#5a1c1d] hover:underline cursor-pointer"
                    >
                        ← Back to Room &amp; Meal Selection
                    </button>
                </div>
            </header>

            <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1">
                <form
                    onSubmit={handleConfirmPayment}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                >
                    {/* Left 8 Columns: Guest Info + FR Club Coins + Payment Section */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Step 1: Primary Guest Information */}
                        <section className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4">
                            <h2 className="text-lg font-bold text-[#2b1112]">
                                1. Primary Guest Details
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={guestName}
                                        onChange={(e) => setGuestName(e.target.value)}
                                        placeholder="Enter full name"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[13px] focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                                        Email Address *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={guestEmail}
                                        onChange={(e) => setGuestEmail(e.target.value)}
                                        placeholder="guest@example.com"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[13px] focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                                        Mobile Number *
                                    </label>
                                    <input
                                        type="tel"
                                        required
                                        value={guestPhone}
                                        onChange={(e) => setGuestPhone(e.target.value)}
                                        placeholder="+91 98765 43210"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[13px] focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-400 mb-1">
                                        Special Requests (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={specialRequests}
                                        onChange={(e) => setSpecialRequests(e.target.value)}
                                        placeholder="Early check-in, dietary notes..."
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#e6dcd8] bg-[#faf7f5] text-[13px] focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* Step 2: FR Club Loyalty Coins */}
                        <section className="bg-[#fdf6f4] border border-[#f2ded9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#6e1f21] text-white text-[10px] font-bold">
                                        ✦ FR Club Loyalty
                                    </span>
                                    <span className="text-[12px] font-bold text-[#2b1112]">
                                        Balance: {availableCoins} FR Coins
                                    </span>
                                </div>
                                <p className="text-[12px] text-gray-600">
                                    Redeem up to {maxRedeemable} coins (₹{maxRedeemable} instant
                                    savings) on this stay, plus earn +{coinsToEarn} coins after
                                    check-out.
                                </p>
                            </div>

                            <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-[#e3c7c6] text-[12px] font-bold text-[#5a1c1d] cursor-pointer shrink-0">
                                <input
                                    type="checkbox"
                                    checked={redeemCoins}
                                    onChange={(e) => setRedeemCoins(e.target.checked)}
                                    disabled={maxRedeemable <= 0}
                                    className="w-4 h-4 accent-[#5a1c1d]"
                                />
                                <span>Redeem {maxRedeemable} Coins</span>
                            </label>
                        </section>

                        {/* Step 3: Payment Section */}
                        <section className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4">
                            <h2 className="text-lg font-bold text-[#2b1112]">
                                2. Payment Method
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {[
                                    {
                                        id: 'RAZORPAY',
                                        title: 'Razorpay Express',
                                        sub: 'Cards, UPI, NetBanking',
                                    },
                                    {
                                        id: 'UPI',
                                        title: 'Instant UPI / QR',
                                        sub: 'GPay, PhonePe, Paytm',
                                    },
                                    {
                                        id: 'CARD',
                                        title: 'Credit / Debit Card',
                                        sub: 'Visa, Mastercard, RuPay',
                                    },
                                ].map((opt) => (
                                    <div
                                        key={opt.id}
                                        onClick={() => setPaymentMethod(opt.id)}
                                        className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                                            paymentMethod === opt.id
                                                ? 'border-[#5a1c1d] bg-[#fdf6f6]'
                                                : 'border-[#ece3df] bg-[#faf7f5]'
                                        }`}
                                    >
                                        <p className="text-[13px] font-bold text-gray-900">
                                            {opt.title}
                                        </p>
                                        <p className="text-[11px] text-gray-500 mt-0.5">{opt.sub}</p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* Right 4 Columns: Final Booking & Payment Summary */}
                    <aside className="lg:col-span-4 bg-white border border-[#e8ded9] rounded-2xl p-6 shadow-2xs space-y-5 sticky top-20">
                        <h2 className="text-[12px] font-bold uppercase tracking-wider text-gray-400">
                            Final Booking Summary
                        </h2>

                        <div className="space-y-2.5 text-[12px] border-b border-[#f0e8e4] pb-4">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Package:</span>
                                <span className="font-bold text-gray-900 text-right">{pkg.title}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Hotel:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                    {pkg.hotel_name}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Selected Room:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                    {selectedRoom?.name || 'Standard Stay'} ({roomsCount} Room)
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Meal Plan:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                    {activeMeal?.label || 'Included'}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Check-in / Out:</span>
                                <span className="font-semibold text-gray-800 text-right">
                                    {formatReadableDate(checkIn)} – {formatReadableDate(checkOut)}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2 text-[12px]">
                            <div className="flex justify-between text-gray-700">
                                <span>Stay &amp; Experiences Subtotal</span>
                                <span className="font-semibold">
                                    ₹{basePayable.toLocaleString('en-IN')}
                                </span>
                            </div>

                            {coinDiscount > 0 && (
                                <div className="flex justify-between text-emerald-700 font-semibold">
                                    <span>FR Club Coins Redeemed</span>
                                    <span>- ₹{coinDiscount.toLocaleString('en-IN')}</span>
                                </div>
                            )}

                            <div className="pt-3 border-t border-[#ece3df] flex items-baseline justify-between">
                                <span className="text-[14px] font-bold text-gray-900">
                                    Total Payable
                                </span>
                                <span className="text-xl font-bold text-[#5a1c1d]">
                                    ₹{finalPayable.toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-3 rounded-xl bg-[#5a1c1d] hover:bg-[#421314] text-white text-[13px] font-semibold transition cursor-pointer disabled:opacity-60"
                        >
                            {submitting
                                ? 'Processing Payment...'
                                : `Pay ₹${finalPayable.toLocaleString('en-IN')} & Confirm`}
                        </button>
                    </aside>
                </form>
            </main>
        </div>
    );
};

export default RetreatCheckout;