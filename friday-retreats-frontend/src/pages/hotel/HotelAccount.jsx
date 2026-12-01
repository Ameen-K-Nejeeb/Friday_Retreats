import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { updateProfileState } from '../../features/auth/authSlice';

const HotelAccount = () => {
    const dispatch = useDispatch();
    const { token, email: authEmail } = useSelector((state) => state.auth);
    const fileInputRef = useRef(null);

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    // Server-synced snapshot
    const [profile, setProfile] = useState({
        id: null,
        employee_id: 'HS-1000',
        full_name: '',
        email: authEmail || '',
        phone_number: '',
        assigned_hotel: 'My Assigned Property',
        department: 'Hotel Operations',
        role_display: 'Hotel Staff',
        is_active: true,
        avatar_url: null,
    });

    // Edit form state
    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        phone_number: '',
    });
    const [avatarPreview, setAvatarPreview] = useState(null);
    const [avatarFile, setAvatarFile] = useState(null);
    const [removeAvatar, setRemoveAvatar] = useState(false);

    useEffect(() => {
        const fetchHotelProfile = async () => {
            setLoading(true);
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/hotel/profile/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const p = res.data;
                setProfile(p);
                setFormData({
                    full_name: p.full_name || '',
                    email: p.email || authEmail || '',
                    phone_number: p.phone_number || '',
                });
                setAvatarPreview(p.avatar_url || null);

                dispatch(
                    updateProfileState({
                        fullName: p.full_name,
                        email: p.email,
                        avatarUrl: p.avatar_url,
                        roleDisplay: p.role_display,
                    })
                );
            } catch (err) {
                console.error('Failed to load hotel staff profile:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchHotelProfile();
    }, [token, authEmail, dispatch]);

    const enterEditMode = () => {
        setFeedback({ type: '', text: '' });
        setFormData({
            full_name: profile.full_name || '',
            email: profile.email || '',
            phone_number: profile.phone_number || '',
        });
        setAvatarPreview(profile.avatar_url || null);
        setAvatarFile(null);
        setRemoveAvatar(false);
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setFeedback({ type: '', text: '' });
        setAvatarPreview(profile.avatar_url || null);
        setAvatarFile(null);
        setRemoveAvatar(false);
        setIsEditing(false);
    };

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setFeedback({ type: 'error', text: 'Profile picture must be 5MB or smaller.' });
            return;
        }

        setFeedback({ type: '', text: '' });
        setRemoveAvatar(false);
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handlePhotoRemove = () => {
        setAvatarFile(null);
        setAvatarPreview(null);
        setRemoveAvatar(true);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSaveChanges = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });

        if (!formData.full_name.trim()) {
            return setFeedback({ type: 'error', text: 'Full Name is required.' });
        }

        const compactPhone = formData.phone_number.replace(/[\s-]/g, '').trim();
        if (compactPhone && !/^\+91[6-9]\d{9}$/.test(compactPhone)) {
            return setFeedback({
                type: 'error',
                text: 'Phone number must be in +91XXXXXXXXXX format (10 digits after +91).',
            });
        }

        setSaving(true);
        try {
            const payload = new FormData();
            payload.append('full_name', formData.full_name.trim());
            payload.append('email', formData.email.trim().toLowerCase());
            payload.append('phone_number', compactPhone);
            if (removeAvatar) {
                payload.append('remove_avatar', 'true');
            } else if (avatarFile) {
                payload.append('avatar', avatarFile);
            }

            const res = await axios.patch(
                'http://127.0.0.1:8000/api/accounts/hotel/profile/',
                payload,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const updated = res.data.profile;
            setProfile(updated);
            setAvatarPreview(updated.avatar_url || null);
            setAvatarFile(null);
            setRemoveAvatar(false);
            setIsEditing(false);

            dispatch(
                updateProfileState({
                    fullName: updated.full_name,
                    email: updated.email,
                    avatarUrl: updated.avatar_url,
                    roleDisplay: updated.role_display,
                })
            );

            setFeedback({ type: 'success', text: 'Profile updated successfully.' });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err.response?.data?.error || 'Failed to update profile.',
            });
        } finally {
            setSaving(false);
        }
    };

    const displayName =
        profile.full_name || (profile.email ? profile.email.split('@')[0] : 'Staff Member');
    const initials = (displayName?.[0] || 'H').toUpperCase();

    if (loading) {
        return (
            <main className="p-8 max-w-6xl w-full mx-auto">
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-12 text-center text-sm text-gray-400">
                    Loading account details...
                </div>
            </main>
        );
    }

    return (
        <main className="p-8 max-w-6xl w-full mx-auto">
            {feedback.text && (
                <div
                    className={`p-3.5 mb-6 text-xs rounded-xl border ${
                        feedback.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                >
                    {feedback.text}
                </div>
            )}

            {/* ==============================================================
                MODE 1: ACCOUNT VIEW SECTION
               ============================================================== */}
            {!isEditing ? (
                <div className="space-y-6">
                    {/* Top Profile Header Card */}
                    <div className="bg-white rounded-2xl border border-[#ece3df] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-5">
                            {/* Rounded-Square Avatar with Pencil Badge */}
                            <div className="relative w-20 h-20 shrink-0">
                                <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#e6dcd8] bg-[#f4e6e6] text-[#5a1c1d] flex items-center justify-center text-2xl font-bold">
                                    {profile.avatar_url ? (
                                        <img
                                            src={profile.avatar_url}
                                            alt={displayName}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        initials
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={enterEditMode}
                                    title="Edit Profile Photo"
                                    className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#7a2324] hover:bg-[#5a1c1d] text-white flex items-center justify-center shadow-sm cursor-pointer"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                    </svg>
                                </button>
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold text-[#14171a] tracking-tight capitalize">
                                    {displayName}
                                </h1>
                                <p className="text-[13px] text-gray-500 mt-0.5">
                                    {profile.role_display} &bull; {profile.assigned_hotel}
                                </p>
                                <span
                                    className={`inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                                        profile.is_active
                                            ? 'bg-[#f8e6e6] text-[#8b2627]'
                                            : 'bg-gray-200 text-gray-600'
                                    }`}
                                >
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                            profile.is_active ? 'bg-[#8b2627]' : 'bg-gray-500'
                                        }`}
                                    />
                                    {profile.is_active ? 'Active Status' : 'Inactive Status'}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={enterEditMode}
                            className="self-start sm:self-center px-4 py-2 bg-white hover:bg-[#faf7f5] text-gray-800 border border-[#dfd5d0] text-[12px] font-semibold rounded-lg inline-flex items-center gap-2 transition cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            <span>Edit Profile</span>
                        </button>
                    </div>

                    {/* Two Side-by-Side Information Cards */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                        {/* Left Card: Personal Information */}
                        <div className="bg-white rounded-2xl border border-[#ece3df] p-6 shadow-xs">
                            <h2 className="text-[15px] font-bold text-[#14171a] pb-4 mb-5 border-b border-[#f1eae6] flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#7a2324]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <span>Personal Information</span>
                            </h2>

                            <div className="space-y-4 text-[13px]">
                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Full Name</span>
                                    <span className="col-span-2 font-semibold text-gray-900 capitalize">
                                        {displayName}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Email</span>
                                    <span className="col-span-2 font-semibold text-gray-900 inline-flex items-center gap-1.5 break-all">
                                        <span>{profile.email}</span>
                                        <svg className="w-3.5 h-3.5 text-[#7a2324] shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Phone</span>
                                    <span className="col-span-2 font-semibold text-gray-900">
                                        {profile.phone_number || 'Not provided'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Right Card: Work Information */}
                        <div className="bg-white rounded-2xl border border-[#ece3df] p-6 shadow-xs">
                            <h2 className="text-[15px] font-bold text-[#14171a] pb-4 mb-5 border-b border-[#f1eae6] flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#7a2324]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span>Work Information</span>
                            </h2>

                            <div className="space-y-4 text-[13px]">
                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Employee ID</span>
                                    <div className="col-span-2">
                                        <span className="px-2.5 py-0.5 text-[11px] font-bold bg-[#f3efed] text-gray-700 rounded">
                                            {profile.employee_id}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Assigned Hotel</span>
                                    <span className="col-span-2 font-semibold text-gray-900">
                                        {profile.assigned_hotel}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Department</span>
                                    <span className="col-span-2 font-semibold text-gray-900">
                                        {profile.department}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <span className="text-gray-500 font-medium">Role</span>
                                    <span className="col-span-2 font-semibold text-gray-900">
                                        {profile.role_display}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* ==============================================================
                    MODE 2: ACCOUNT EDIT PROFILE SECTION
                   ============================================================== */
                <form onSubmit={handleSaveChanges}>
                    {/* Breadcrumb */}
                    <div className="text-[12px] text-gray-500 mb-2 flex items-center gap-2">
                        <Link to="/hotel/settings" className="hover:text-[#5a1c1d]">
                            Settings
                        </Link>
                        <span>&rsaquo;</span>
                        <button
                            type="button"
                            onClick={handleCancelEdit}
                            className="hover:text-[#5a1c1d] cursor-pointer"
                        >
                            Account
                        </button>
                        <span>&rsaquo;</span>
                        <span className="font-semibold text-gray-900">Edit Profile</span>
                    </div>

                    {/* Title & Subtitle */}
                    <div className="mb-7">
                        <h1 className="text-3xl font-bold text-[#6b1d1e] tracking-tight">
                            Edit Profile
                        </h1>
                        <p className="text-[13px] text-gray-500 mt-1">
                            Manage your personal information and view your organizational details.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Column: Editable Personal Information Card */}
                        <div className="lg:col-span-7">
                            <div className="bg-white rounded-2xl border border-[#ece3df] p-6 shadow-xs">
                                <h2 className="text-[16px] font-bold text-[#14171a] pb-4 mb-6 border-b border-[#f1eae6] flex items-center gap-2">
                                    <svg className="w-4 h-4 text-[#7a2324]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    <span>Personal Information</span>
                                </h2>

                                {/* Profile Picture Row */}
                                <div className="flex items-center gap-5 mb-6">
                                    <div className="w-16 h-16 rounded-full overflow-hidden border border-[#e6dcd8] bg-[#f4e6e6] text-[#5a1c1d] flex items-center justify-center text-xl font-bold shrink-0">
                                        {avatarPreview ? (
                                            <img
                                                src={avatarPreview}
                                                alt="Profile Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            initials
                                        )}
                                    </div>

                                    <div>
                                        <p className="text-[13px] font-bold text-gray-900">
                                            Profile Picture
                                        </p>
                                        <p className="text-[11px] text-gray-400 mt-0.5 mb-2.5">
                                            JPG, GIF or PNG. Max size of 5MB.
                                        </p>

                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/png, image/jpeg, image/gif, image/webp"
                                            onChange={handlePhotoChange}
                                            className="hidden"
                                        />

                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="px-3.5 py-1.5 text-[12px] font-semibold text-gray-800 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition cursor-pointer"
                                            >
                                                Change
                                            </button>

                                            {avatarPreview && (
                                                <button
                                                    type="button"
                                                    onClick={handlePhotoRemove}
                                                    className="text-[12px] font-semibold text-[#8b2627] hover:underline cursor-pointer"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Form Fields */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                            Full Name
                                        </label>
                                        <div className="relative">
                                            <span className="absolute left-3.5 top-3 text-gray-400">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                            </span>
                                            <input
                                                type="text"
                                                required
                                                value={formData.full_name}
                                                onChange={(e) =>
                                                    setFormData((prev) => ({
                                                        ...prev,
                                                        full_name: e.target.value.replace(/[0-9]/g, ''),
                                                    }))
                                                }
                                                placeholder="Enter full name"
                                                className="w-full pl-10 pr-4 py-2.5 text-[13px] bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                                Email Address
                                            </label>
                                            <div className="relative">
                                                <span className="absolute left-3.5 top-3 text-gray-400">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                                    </svg>
                                                </span>
                                                <input
                                                    type="email"
                                                    required
                                                    value={formData.email}
                                                    onChange={(e) =>
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            email: e.target.value,
                                                        }))
                                                    }
                                                    className="w-full pl-10 pr-3.5 py-2.5 text-[13px] bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[12px] font-semibold text-gray-700 mb-1.5">
                                                Phone Number
                                            </label>
                                            <div className="relative">
                                                <span className="absolute left-3.5 top-3 text-gray-400">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                    </svg>
                                                </span>
                                                <input
                                                    type="tel"
                                                    value={formData.phone_number}
                                                    onChange={(e) =>
                                                        setFormData((prev) => ({
                                                            ...prev,
                                                            phone_number: e.target.value.replace(/[^\d+\s-]/g, ''),
                                                        }))
                                                    }
                                                    placeholder="+91 98765 43210"
                                                    className="w-full pl-10 pr-3.5 py-2.5 text-[13px] bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Cancel & Save Changes Bar */}
                            <div className="flex items-center justify-end gap-5 mt-6">
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleCancelEdit}
                                    className="text-[13px] font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2.5 text-[13px] font-semibold text-white bg-[#6b1d1e] hover:bg-[#521516] disabled:opacity-60 rounded-lg inline-flex items-center gap-2 shadow-xs transition cursor-pointer"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                                    </svg>
                                    <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Right Column: Read-Only Work Information Card */}
                        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#ece3df] p-6 shadow-xs">
                            <h2 className="text-[16px] font-bold text-[#14171a] pb-4 mb-5 border-b border-[#f1eae6] flex items-center gap-2">
                                <svg className="w-4 h-4 text-[#7a2324]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span>Work Information</span>
                            </h2>

                            <div className="space-y-4 text-[13px]">
                                <div>
                                    <p className="text-[11px] text-gray-400 font-medium">Employee ID</p>
                                    <p className="font-bold text-gray-800 mt-0.5 inline-flex items-center gap-1.5">
                                        <span>{profile.employee_id}</span>
                                        <span className="text-gray-400 text-xs" title="System-generated ID">
                                            &#9432;
                                        </span>
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[11px] text-gray-400 font-medium">Assigned Property</p>
                                    <p className="font-semibold text-gray-800 mt-0.5 inline-flex items-center gap-1.5">
                                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                        </svg>
                                        <span>{profile.assigned_hotel}</span>
                                    </p>
                                </div>

                                <div>
                                    <p className="text-[11px] text-gray-400 font-medium">Department</p>
                                    <div className="mt-1">
                                        <span className="inline-block px-2.5 py-0.5 text-[11px] font-semibold rounded bg-[#f5e7e7] text-[#7a2324]">
                                            {profile.department}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-[11px] text-gray-400 font-medium">Role</p>
                                    <p className="font-semibold text-gray-800 mt-0.5">
                                        {profile.role_display}
                                    </p>
                                </div>
                            </div>

                            {/* HR Lock Notice */}
                            <div className="mt-6 p-3.5 rounded-xl bg-[#f7f4f2] border border-[#ebe4e0] flex items-start gap-2.5">
                                <svg className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <p className="text-[11px] text-gray-500 leading-relaxed">
                                    Work information is managed by HR. If these details are incorrect, please contact your department head.
                                </p>
                            </div>
                        </div>
                    </div>
                </form>
            )}
        </main>
    );
};

export default HotelAccount;