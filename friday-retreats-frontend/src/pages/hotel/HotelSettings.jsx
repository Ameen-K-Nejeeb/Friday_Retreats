import React, { useState } from 'react';

const HotelSettings = () => {
    const [notifications, setNotifications] = useState({
        newFrBooking: true,
        externalUpdates: true,
        lowAvailability: true,
        blockEndingSoon: true,
    });
    const [savedMsg, setSavedMsg] = useState('');

    const toggle = (key) => {
        setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
        setSavedMsg('Notification preferences updated.');
        setTimeout(() => setSavedMsg(''), 2500);
    };

    return (
        <div className="p-8 max-w-4xl w-full mx-auto space-y-6">
            {savedMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium">
                    {savedMsg}
                </div>
            )}

            <div>
                <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">
                    Account Settings
                </h1>
                <p className="text-[13px] text-gray-500 mt-1">
                    Manage your account security and operational alert preferences.
                </p>
            </div>

            {/* Notification Settings */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#4a1516]">Notification Settings</h2>

                {[
                    {
                        key: 'newFrBooking',
                        title: 'New Friday Retreats Booking',
                        desc: 'Receive alerts whenever a guest books your property via Friday Retreats.',
                    },
                    {
                        key: 'externalUpdates',
                        title: 'External Booking Updates',
                        desc: 'Daily digest at 08:00 AM for walk-in and phone reservations.',
                    },
                    {
                        key: 'lowAvailability',
                        title: 'Low Room Availability',
                        desc: 'Alert when open rooms drop below the 10% threshold.',
                    },
                    {
                        key: 'blockEndingSoon',
                        title: 'Room Block Ending Soon',
                        desc: 'Reminder before maintenance or manual room blocks expire.',
                    },
                ].map((item) => (
                    <div
                        key={item.key}
                        className="flex items-center justify-between py-2.5 border-b border-[#f0e8e4] last:border-0"
                    >
                        <div>
                            <p className="text-[13px] font-bold text-gray-900">{item.title}</p>
                            <p className="text-[12px] text-gray-500">{item.desc}</p>
                        </div>
                        <input
                            type="checkbox"
                            checked={notifications[item.key]}
                            onChange={() => toggle(item.key)}
                            className="w-4 h-4 accent-[#5a1c1d] cursor-pointer"
                        />
                    </div>
                ))}
            </div>

            {/* Login Activity */}
            <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-3">
                <h2 className="text-base font-bold text-[#4a1516]">Login Activity</h2>
                <p className="text-[12px] text-gray-500">Recent sessions on your account</p>
                <div className="p-3.5 rounded-xl bg-[#faf7f5] border border-[#ece3df] flex items-center justify-between text-[13px]">
                    <div>
                        <p className="font-bold text-gray-900">Windows PC, Chrome</p>
                        <p className="text-[11px] text-gray-500">Hotel Operations Portal</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        Active Now
                    </span>
                </div>
            </div>
        </div>
    );
};

export default HotelSettings;