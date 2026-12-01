import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfileState } from '../../features/auth/authSlice';

const UserProfile = () => {
    const dispatch = useDispatch();
    const { token, email: authEmail } = useSelector((state) => state.auth);
    const fileInputRef = useRef(null);

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    // Saved server snapshot (for Cancel rollback)
    const [savedProfile, setSavedProfile] = useState({
        full_name: '',
        email: authEmail || '',
        phone_number: '',
        date_of_birth: '',
        date_of_birth_display: '',
        gender: '',
        nationality: '',
        primary_address: '',
        avatar_url: null,
        two_factor_enabled: true,
        member_since: 2026,
        has_usable_password: true,
    });

    // Editable form state
    const [formData, setFormData] = useState({
        full_name: '',
        phone_number: '',
        date_of_birth: '',
        gender: '',
        nationality: '',
        primary_address: '',
    });
    const [avatarPreview, setAvatarPreview] = useState(null);

    // Password Update Modal State
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState('');

    useEffect(() => {
        const fetchUserProfile = async () => {
            setLoading(true);
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/user/profile/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const p = res.data;
                setSavedProfile(p);
                setFormData({
                    full_name: p.full_name || '',
                    phone_number: p.phone_number || '',
                    date_of_birth: p.date_of_birth || '',
                    gender: p.gender || '',
                    nationality: p.nationality || '',
                    primary_address: p.primary_address || '',
                });
                setAvatarPreview(p.avatar_url || null);

                dispatch(
                    updateProfileState({
                        fullName: p.full_name,
                        email: p.email,
                        avatarUrl: p.avatar_url,
                    })
                );
            } catch (err) {
                console.error('Failed to load customer profile:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchUserProfile();
    }, [token, dispatch]);

    // Upload avatar immediately when camera button is used
    const handleAvatarChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setFeedback({ type: '', text: '' });
        setAvatarPreview(URL.createObjectURL(file));

        try {
            const payload = new FormData();
            payload.append('avatar', file);

            const res = await axios.patch(
                'http://127.0.0.1:8000/api/accounts/user/profile/',
                payload,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            const updated = res.data.profile;
            setSavedProfile(updated);
            if (updated.avatar_url) setAvatarPreview(updated.avatar_url);

            dispatch(
                updateProfileState({
                    fullName: updated.full_name,
                    email: updated.email,
                    avatarUrl: updated.avatar_url,
                })
            );
            setFeedback({ type: 'success', text: 'Profile photo updated.' });
        } catch (err) {
            setAvatarPreview(savedProfile.avatar_url);
            setFeedback({
                type: 'error',
                text: err.response?.data?.error || 'Failed to upload profile photo.',
            });
        }
    };

    const handleNameInput = (e) => {
        const noDigits = e.target.value.replace(/[0-9]/g, '');
        setFormData((prev) => ({ ...prev, full_name: noDigits }));
    };

    const handleCancelEdit = () => {
        setFormData({
            full_name: savedProfile.full_name || '',
            phone_number: savedProfile.phone_number || '',
            date_of_birth: savedProfile.date_of_birth || '',
            gender: savedProfile.gender || '',
            nationality: savedProfile.nationality || '',
            primary_address: savedProfile.primary_address || '',
        });
        setFeedback({ type: '', text: '' });
        setIsEditing(false);
    };

    const handleSaveChanges = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });

        if (!formData.full_name.trim()) {
            return setFeedback({ type: 'error', text: 'Full Name is required.' });
        }

        setSaving(true);
        try {
            const res = await axios.patch(
                'http://127.0.0.1:8000/api/accounts/user/profile/',
                {
                    full_name: formData.full_name.trim(),
                    phone_number: formData.phone_number.trim(),
                    date_of_birth: formData.date_of_birth,
                    gender: formData.gender,
                    nationality: formData.nationality.trim(),
                    primary_address: formData.primary_address.trim(),
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const updated = res.data.profile;
            setSavedProfile(updated);
            setFormData({
                full_name: updated.full_name || '',
                phone_number: updated.phone_number || '',
                date_of_birth: updated.date_of_birth || '',
                gender: updated.gender || '',
                nationality: updated.nationality || '',
                primary_address: updated.primary_address || '',
            });
            setIsEditing(false);

            dispatch(
                updateProfileState({
                    fullName: updated.full_name,
                    email: updated.email,
                    avatarUrl: updated.avatar_url,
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

    const handleToggle2FA = async () => {
        const nextState = !savedProfile.two_factor_enabled;
        setSavedProfile((prev) => ({ ...prev, two_factor_enabled: nextState }));
        try {
            const res = await axios.patch(
                'http://127.0.0.1:8000/api/accounts/user/profile/',
                { two_factor_enabled: nextState },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setSavedProfile(res.data.profile);
            setFeedback({
                type: 'success',
                text: `Two-Factor Authentication ${nextState ? 'enabled' : 'disabled'}.`,
            });
        } catch (err) {
            setSavedProfile((prev) => ({ ...prev, two_factor_enabled: !nextState }));
            setFeedback({
                type: 'error',
                text: err.response?.data?.error || 'Failed to update 2FA setting.',
            });
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPasswordError('');

        if (newPassword.length < 8) {
            return setPasswordError('New password must be at least 8 characters.');
        }
        if (newPassword !== confirmPassword) {
            return setPasswordError('New passwords do not match.');
        }

        setPasswordLoading(true);
        try {
            await axios.post(
                'http://127.0.0.1:8000/api/accounts/user/profile/change-password/',
                {
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_password: confirmPassword,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setShowPasswordModal(false);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setSavedProfile((prev) => ({ ...prev, has_usable_password: true }));
            setFeedback({ type: 'success', text: 'Password updated successfully.' });
        } catch (err) {
            setPasswordError(err.response?.data?.error || 'Failed to update password.');
        } finally {
            setPasswordLoading(false);
        }
    };

    const displayName =
        savedProfile.full_name ||
        (savedProfile.email ? savedProfile.email.split('@')[0] : 'Member');
    const initials = (displayName?.[0] || 'U').toUpperCase();

    if (loading) {
        return (
            <main className="p-8 max-w-6xl w-full mx-auto">
                <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-12 text-center text-sm text-gray-400">
                    Loading your profile...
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

            {/* Top Profile Summary Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-5">
                    {/* Avatar with Camera Overlay */}
                    <div className="relative w-20 h-20 shrink-0">
                        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#e6dcd8] bg-[#f4e6e6] text-[#4a1516] flex items-center justify-center text-2xl font-bold">
                            {avatarPreview ? (
                                <img
                                    src={avatarPreview}
                                    alt={displayName}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                initials
                            )}
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png, image/jpeg, image/webp"
                            onChange={handleAvatarChange}
                            className="hidden"
                        />

                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            title="Change Profile Photo"
                            className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-1 bg-white/95 hover:bg-white border border-gray-200 rounded-md px-2 py-0.5 shadow-xs text-gray-700 cursor-pointer"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </button>
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-[#14171a] tracking-tight capitalize">
                            {displayName}
                        </h1>
                        <p className="text-[12px] text-gray-500 mt-1 flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>Member since {savedProfile.member_since}</span>
                        </p>
                    </div>
                </div>

                {!isEditing && (
                    <button
                        type="button"
                        onClick={() => {
                            setFeedback({ type: '', text: '' });
                            setIsEditing(true);
                        }}
                        className="self-start sm:self-auto px-4 py-2 bg-[#4a1516] hover:bg-[#380f10] text-white text-[12px] font-semibold rounded-lg inline-flex items-center gap-2 shadow-xs transition cursor-pointer"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                        <span>Edit Profile</span>
                    </button>
                )}
            </div>

            {/* Main 2-Column Content Grid */}
            <form onSubmit={handleSaveChanges}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left Column: Personal Information + Contact Information */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Personal Information Card */}
                        <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs">
                            <h2 className="text-base font-bold text-[#14171a] pb-4 mb-5 border-b border-[#ece3df]">
                                Personal Information
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                {/* Full Name */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Full Name
                                    </label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            required
                                            value={formData.full_name}
                                            onChange={handleNameInput}
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    ) : (
                                        <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                            {savedProfile.full_name || 'Not set'}
                                        </div>
                                    )}
                                </div>

                                {/* Date of Birth */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Date of Birth
                                    </label>
                                    {isEditing ? (
                                        <input
                                            type="date"
                                            value={formData.date_of_birth}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    date_of_birth: e.target.value,
                                                }))
                                            }
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    ) : (
                                        <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                            {savedProfile.date_of_birth_display || 'Not set'}
                                        </div>
                                    )}
                                </div>

                                {/* Gender */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Gender
                                    </label>
                                    {isEditing ? (
                                        <select
                                            value={formData.gender}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    gender: e.target.value,
                                                }))
                                            }
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        >
                                            <option value="">Select gender</option>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    ) : (
                                        <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                            {savedProfile.gender || 'Not set'}
                                        </div>
                                    )}
                                </div>

                                {/* Nationality */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Nationality
                                    </label>
                                    {isEditing ? (
                                        <input
                                            type="text"
                                            placeholder="e.g., India"
                                            value={formData.nationality}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    nationality: e.target.value.replace(/[0-9]/g, ''),
                                                }))
                                            }
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    ) : (
                                        <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                            {savedProfile.nationality || 'Not set'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Contact Information Card */}
                        <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs">
                            <h2 className="text-base font-bold text-[#14171a] pb-4 mb-5 border-b border-[#ece3df]">
                                Contact Information
                            </h2>

                            <div className="space-y-4">
                                {/* Email Address */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Email Address
                                    </label>
                                    <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                        {savedProfile.email}
                                    </div>
                                </div>

                                {/* Phone Number */}
                                <div className="sm:w-1/2 sm:pr-2.5">
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Phone Number
                                    </label>
                                    {isEditing ? (
                                        <input
                                            type="tel"
                                            placeholder="+91 98765 43210"
                                            value={formData.phone_number}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    phone_number: e.target.value.replace(/[^\d+\s-]/g, ''),
                                                }))
                                            }
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    ) : (
                                        <div className="px-3.5 py-2.5 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg">
                                            {savedProfile.phone_number || 'Not set'}
                                        </div>
                                    )}
                                </div>

                                {/* Primary Address */}
                                <div>
                                    <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                        Primary Address
                                    </label>
                                    {isEditing ? (
                                        <textarea
                                            rows={3}
                                            placeholder="Enter street address, city, state, country"
                                            value={formData.primary_address}
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    primary_address: e.target.value,
                                                }))
                                            }
                                            className="w-full px-3.5 py-2.5 text-[13px] font-medium bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    ) : (
                                        <div className="px-3.5 py-3 text-[13px] font-medium text-gray-800 bg-[#f4f1ef] rounded-lg whitespace-pre-line min-h-[64px]">
                                            {savedProfile.primary_address || 'Not set'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Account Security */}
                    <div className="lg:col-span-4 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs">
                        <h2 className="text-base font-bold text-[#14171a] pb-4 mb-5 border-b border-[#ece3df]">
                            Account Security
                        </h2>

                        <div className="space-y-5">
                            {/* Password */}
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                    Password
                                </label>
                                <div className="px-3.5 py-2.5 bg-[#f4f1ef] rounded-lg flex items-center justify-between">
                                    <span className="text-[13px] tracking-widest text-gray-700 font-bold">
                                        &bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPasswordError('');
                                            setShowPasswordModal(true);
                                        }}
                                        className="text-[12px] font-bold text-[#5a1c1d] hover:underline cursor-pointer"
                                    >
                                        Update
                                    </button>
                                </div>
                            </div>

                            {/* Two-Factor Authentication */}
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 mb-1.5">
                                    Two-Factor Authentication
                                </label>
                                <div
                                    className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between transition-colors ${
                                        savedProfile.two_factor_enabled
                                            ? 'bg-[#eef7f0] border-[#d3ebd8]'
                                            : 'bg-[#f4f1ef] border-[#e6dcd8]'
                                    }`}
                                >
                                    <span
                                        className={`inline-flex items-center gap-2 text-[13px] font-semibold ${
                                            savedProfile.two_factor_enabled
                                                ? 'text-[#1b5e20]'
                                                : 'text-gray-600'
                                        }`}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                        <span>
                                            {savedProfile.two_factor_enabled ? 'Enabled' : 'Disabled'}
                                        </span>
                                    </span>

                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={savedProfile.two_factor_enabled}
                                        aria-label="Toggle Two-Factor Authentication"
                                        onClick={handleToggle2FA}
                                        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                            savedProfile.two_factor_enabled
                                                ? 'bg-[#1b5e20]'
                                                : 'bg-gray-300'
                                        }`}
                                    >
                                        <span
                                            className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                                                savedProfile.two_factor_enabled
                                                    ? 'translate-x-5'
                                                    : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Info Notice Card */}
                            <div className="p-4 rounded-xl bg-[#faf6f5] border border-[#e6dcd8] flex items-start gap-2.5">
                                <svg className="w-4 h-4 text-gray-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="text-[11px] text-gray-600 leading-relaxed">
                                    Keeping your contact information up to date ensures you receive important travel documents and exclusive FR Club offers without delay.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Cancel & Save Changes Bar */}
                <div className="flex items-center justify-end gap-3 mt-7">
                    <button
                        type="button"
                        disabled={!isEditing || saving}
                        onClick={handleCancelEdit}
                        className="px-5 py-2 text-[12px] font-semibold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={!isEditing || saving}
                        className={`px-5 py-2 text-[12px] font-semibold text-white rounded-lg transition ${
                            isEditing
                                ? 'bg-[#4a1516] hover:bg-[#380f10] cursor-pointer'
                                : 'bg-[#a38989] cursor-not-allowed'
                        }`}
                    >
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>

            {/* Change Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-[#e6dcd8] max-w-md w-full p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-[#4a1516] mb-1">
                            {savedProfile.has_usable_password ? 'Update Password' : 'Set Account Password'}
                        </h3>
                        <p className="text-xs text-gray-500 mb-4">
                            Choose a strong password of at least 8 characters.
                        </p>

                        {passwordError && (
                            <div className="p-2.5 mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                                {passwordError}
                            </div>
                        )}

                        <form onSubmit={handleChangePassword} className="space-y-3.5">
                            {savedProfile.has_usable_password && (
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
                                        Current Password
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        className="w-full px-3.5 py-2 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
                                    New Password
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full px-3.5 py-2 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
                                    Confirm New Password
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full px-3.5 py-2 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setShowPasswordModal(false)}
                                    className="px-4 py-2 text-[12px] font-semibold text-gray-600 hover:text-gray-900 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={passwordLoading}
                                    className="px-5 py-2 text-[12px] font-semibold text-white bg-[#4a1516] hover:bg-[#380f10] disabled:opacity-60 rounded-lg transition cursor-pointer"
                                >
                                    {passwordLoading ? 'Updating...' : 'Save Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
};

export default UserProfile;