import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfileState } from '../../features/auth/authSlice';

const PROFILE_API = 'http://127.0.0.1:8000/api/accounts/hotel/profile/';

const HotelAccount = () => {
    const dispatch = useDispatch();
    const { token } = useSelector((state) => state.auth);

    const [profile, setProfile] = useState(null);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [avatarFile, setAvatarFile] = useState(null);
    const [saving, setSaving] = useState(false);
    const [toastMsg, setToastMsg] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            if (!token) return;
            try {
                const res = await axios.get(PROFILE_API, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setProfile(res.data);
                setFullName(res.data.full_name || '');
                setEmail(res.data.email || '');
                setPhoneNumber(res.data.phone_number || '');
            } catch (err) {
                console.error('Failed to load hotel account profile:', err);
            }
        };
        fetchProfile();
    }, [token]);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('full_name', fullName);
            payload.append('email', email);
            payload.append('phone_number', phoneNumber);
            if (avatarFile) payload.append('avatar', avatarFile);

            const res = await axios.patch(PROFILE_API, payload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data',
                },
            });
            const updated = res.data.profile;
            setProfile(updated);
            dispatch(
                updateProfileState({
                    fullName: updated.full_name,
                    email: updated.email,
                    avatarUrl: updated.avatar_url,
                    roleDisplay: updated.role_display,
                })
            );
            setToastMsg('Profile updated successfully.');
            setTimeout(() => setToastMsg(''), 3000);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update profile.');
        } finally {
            setSaving(false);
        }
    };

    if (!profile) {
        return <div className="p-8 text-[13px] text-gray-500">Loading account details...</div>;
    }

    return (
        <div className="p-8 max-w-5xl w-full mx-auto space-y-6">
            {toastMsg && (
                <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] font-medium">
                    {toastMsg}
                </div>
            )}

            <div>
                <h1 className="text-2xl font-bold text-[#4a1516] tracking-tight">Account</h1>
                <p className="text-[13px] text-gray-500 mt-1">
                    Manage your personal information and view your organizational details.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Personal Information */}
                <form
                    onSubmit={handleSave}
                    className="lg:col-span-2 bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4"
                >
                    <h2 className="text-base font-bold text-[#4a1516]">Personal Information</h2>

                    <div className="flex items-center gap-4 pb-3 border-b border-[#f0e8e4]">
                        <div className="w-16 h-16 rounded-full bg-[#4a0e10] text-white font-bold text-xl flex items-center justify-center overflow-hidden">
                            {profile.avatar_url ? (
                                <img
                                    src={profile.avatar_url}
                                    alt={fullName}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                (fullName?.[0] || 'H').toUpperCase()
                            )}
                        </div>
                        <div>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                                className="text-[12px] text-gray-600"
                            />
                            <p className="text-[11px] text-gray-400 mt-1">
                                JPG, GIF or PNG. Max size of 5MB.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Full Name
                            </label>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                        <div>
                            <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                                Email Address
                            </label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold text-gray-700 mb-1">
                            Phone Number
                        </label>
                        <input
                            type="text"
                            placeholder="+919876543210"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="w-full px-3.5 py-2 text-[13px] border border-[#e6dcd8] rounded-xl"
                        />
                    </div>

                    <div className="pt-2 flex justify-end">
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2 rounded-xl text-[13px] font-semibold bg-[#5a1c1d] text-white cursor-pointer"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>

                {/* Work Information */}
                <div className="bg-white border border-[#e8ded9] rounded-2xl p-6 space-y-4 h-fit">
                    <h2 className="text-base font-bold text-[#4a1516]">Work Information</h2>
                    <div className="space-y-3 text-[13px]">
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">Employee ID</p>
                            <p className="font-bold text-gray-900">{profile.employee_id}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">
                                Assigned Property
                            </p>
                            <p className="font-bold text-[#5a1c1d]">{profile.assigned_hotel}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">Department</p>
                            <p className="font-semibold text-gray-800">{profile.department}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase text-gray-400">Role</p>
                            <p className="font-semibold text-gray-800">{profile.role_display}</p>
                        </div>
                    </div>
                    <p className="text-[11px] text-gray-400 pt-3 border-t border-[#f0e8e4]">
                        Work information is managed by HR/Admin. Contact Operations if any detail requires updating.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default HotelAccount;