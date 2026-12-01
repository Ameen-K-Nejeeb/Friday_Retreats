import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { updateProfileState } from '../../features/auth/authSlice';

const AdminProfile = () => {
    const dispatch = useDispatch();
    const { token, email: authEmail } = useSelector((state) => state.auth);
    const fileInputRef = useRef(null);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState(authEmail || '');
    const [roleDisplay, setRoleDisplay] = useState('Administrator');
    const [avatarPreview, setAvatarPreview] = useState(null);
    const [avatarFile, setAvatarFile] = useState(null);

    const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(true);
    const [pushNotifications, setPushNotifications] = useState(false);
    const [smsAlerts, setSmsAlerts] = useState(true);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    // Change Password Modal State
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState('');

    useEffect(() => {
        const fetchProfile = async () => {
            setLoading(true);
            try {
                const res = await axios.get('http://127.0.0.1:8000/api/accounts/admin/profile/', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const p = res.data;
                setFullName(p.full_name || '');
                setEmail(p.email || authEmail || '');
                setRoleDisplay(p.role_display || 'Administrator');
                setAvatarPreview(p.avatar_url || null);
                setTwoFactorEnabled(Boolean(p.two_factor_enabled));
                setEmailNotifications(Boolean(p.email_notifications));
                setPushNotifications(Boolean(p.push_notifications));
                setSmsAlerts(Boolean(p.sms_alerts));

                dispatch(
                    updateProfileState({
                        fullName: p.full_name,
                        email: p.email,
                        avatarUrl: p.avatar_url,
                        roleDisplay: p.role_display,
                    })
                );
            } catch (err) {
                console.error('Failed to fetch admin profile:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [token, authEmail, dispatch]);

    const handleNameChange = (e) => {
        const cleaned = e.target.value.replace(/[0-9]/g, '');
        setFullName(cleaned);
    };

    const handlePhotoSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarFile(file);
        setAvatarPreview(URL.createObjectURL(file));
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setFeedback({ type: '', text: '' });

        if (!fullName.trim()) {
            return setFeedback({ type: 'error', text: 'Full Name is required.' });
        }

        setSaving(true);
        try {
            const formData = new FormData();
            formData.append('full_name', fullName.trim());
            formData.append('email', email.trim().toLowerCase());
            if (avatarFile) {
                formData.append('avatar', avatarFile);
            }

            // Do NOT set Content-Type manually so Axios includes the multipart boundary
            const res = await axios.patch(
                'http://127.0.0.1:8000/api/accounts/admin/profile/',
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const updated = res.data.profile;
            setFullName(updated.full_name);
            setEmail(updated.email);
            setRoleDisplay(updated.role_display);
            if (updated.avatar_url) {
                setAvatarPreview(updated.avatar_url);
            }
            setAvatarFile(null);

            // Sync Redux immediately so the left sidebar updates live
            dispatch(
                updateProfileState({
                    fullName: updated.full_name,
                    email: updated.email,
                    avatarUrl: updated.avatar_url,
                    roleDisplay: updated.role_display,
                })
            );

            setFeedback({ type: 'success', text: 'Profile changes saved successfully.' });
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err.response?.data?.error || 'Failed to save profile changes.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleToggleSetting = async (field, nextValue, setter) => {
        setter(nextValue);
        try {
            await axios.patch(
                'http://127.0.0.1:8000/api/accounts/admin/profile/',
                { [field]: nextValue },
                { headers: { Authorization: `Bearer ${token}` } }
            );
        } catch (err) {
            setter(!nextValue);
            setFeedback({
                type: 'error',
                text: err.response?.data?.error || 'Failed to update preference.',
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
                'http://127.0.0.1:8000/api/accounts/admin/profile/change-password/',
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
            setFeedback({ type: 'success', text: 'Password updated successfully.' });
        } catch (err) {
            setPasswordError(err.response?.data?.error || 'Failed to change password.');
        } finally {
            setPasswordLoading(false);
        }
    };

    const initials = (fullName?.[0] || email?.[0] || 'A').toUpperCase();

    return (
        <div className="flex-1 flex flex-col bg-[#faf7f5] min-h-screen">
            {/* Top Bar */}
            <header className="h-16 bg-[#fdfbf9] border-b border-[#ece3df] px-8 flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#5a1c1d]">Friday Retreats Admin</h2>
                <div className="w-8 h-8 rounded-full overflow-hidden bg-[#5a1c1d] text-white text-xs font-bold flex items-center justify-center">
                    {avatarPreview ? (
                        <img
                            src={avatarPreview}
                            alt="Admin"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        initials
                    )}
                </div>
            </header>

            <main className="p-8 max-w-6xl w-full mx-auto">
                {/* Breadcrumb */}
                <div className="text-[12px] text-gray-500 mb-2 flex items-center gap-2">
                    <Link to="/admin/dashboard" className="hover:text-[#5a1c1d]">
                        Home
                    </Link>
                    <span>&rsaquo;</span>
                    <span>Settings</span>
                    <span>&rsaquo;</span>
                    <span className="font-semibold text-[#5a1c1d]">Staff Settings</span>
                </div>

                {/* Page Title */}
                <h1 className="text-3xl font-bold text-[#4a1516] tracking-tight mb-7">
                    Admin Profile
                </h1>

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

                {loading ? (
                    <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-12 text-center text-sm text-gray-400">
                        Loading admin profile...
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Left Card: Profile Information */}
                        <form
                            onSubmit={handleSaveProfile}
                            className="lg:col-span-8 bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-7 shadow-xs"
                        >
                            <h2 className="text-lg font-bold text-[#4a1516] pb-4 mb-6 border-b border-[#ece3df]">
                                Profile Information
                            </h2>

                            <div className="flex flex-col sm:flex-row gap-8">
                                {/* Avatar & Upload New */}
                                <div className="flex flex-col items-center shrink-0">
                                    <div className="w-24 h-24 rounded-full overflow-hidden border border-[#e6dcd8] bg-[#f4e6e6] text-[#5a1c1d] flex items-center justify-center text-2xl font-bold">
                                        {avatarPreview ? (
                                            <img
                                                src={avatarPreview}
                                                alt="Admin Avatar"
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
                                        onChange={handlePhotoSelect}
                                        className="hidden"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="mt-3 text-[12px] font-bold text-[#5a1c1d] hover:underline cursor-pointer"
                                    >
                                        Upload New
                                    </button>

                                    {avatarFile && (
                                        <span className="mt-1 text-[10px] text-gray-500 max-w-[110px] truncate">
                                            {avatarFile.name}
                                        </span>
                                    )}
                                </div>

                                {/* Form Inputs */}
                                <div className="flex-1 space-y-4">
                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-800 mb-1.5">
                                            Full Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={fullName}
                                            onChange={handleNameChange}
                                            placeholder="Enter full name"
                                            className="w-full px-3.5 py-2.5 text-[13px] bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-800 mb-1.5">
                                            Email Address
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full px-3.5 py-2.5 text-[13px] bg-white border border-[#dfd5d0] rounded-lg focus:outline-none focus:border-[#5a1c1d]"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[12px] font-semibold text-gray-800 mb-1.5">
                                            Role
                                        </label>
                                        <input
                                            type="text"
                                            disabled
                                            value={roleDisplay}
                                            className="w-full px-3.5 py-2.5 text-[13px] bg-[#f4efec] text-gray-600 border border-[#e6dcd8] rounded-lg cursor-not-allowed"
                                        />
                                    </div>

                                    <div className="pt-3 flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className="px-6 py-2.5 text-[12px] font-semibold text-white bg-[#4a1516] hover:bg-[#380f10] disabled:opacity-60 rounded-lg transition cursor-pointer"
                                        >
                                            {saving ? 'Saving...' : 'Save Changes'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </form>

                        {/* Right Column: Security + Notifications */}
                        <div className="lg:col-span-4 space-y-6">
                            {/* Security Card */}
                            <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs">
                                <h2 className="text-lg font-bold text-[#4a1516] pb-3.5 mb-5 border-b border-[#ece3df]">
                                    Security
                                </h2>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setPasswordError('');
                                        setShowPasswordModal(true);
                                    }}
                                    className="w-full py-2.5 px-4 mb-5 border border-[#5a1c1d] text-[#5a1c1d] hover:bg-[#fdf2f2] text-[12px] font-semibold rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                    </svg>
                                    <span>Change Password</span>
                                </button>

                                <div className="flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-[13px] font-semibold text-gray-800">
                                            Two-Factor Auth (2FA)
                                        </p>
                                        <p className="text-[11px] text-gray-400">Recommended</p>
                                    </div>

                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={twoFactorEnabled}
                                        onClick={() =>
                                            handleToggleSetting(
                                                'two_factor_enabled',
                                                !twoFactorEnabled,
                                                setTwoFactorEnabled
                                            )
                                        }
                                        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                            twoFactorEnabled ? 'bg-[#4a1516]' : 'bg-gray-200'
                                        }`}
                                    >
                                        <span
                                            className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                                                twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                                            }`}
                                        />
                                    </button>
                                </div>
                            </div>

                            {/* Notifications Card */}
                            <div className="bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-6 shadow-xs">
                                <h2 className="text-lg font-bold text-[#4a1516] pb-3.5 mb-5 border-b border-[#ece3df]">
                                    Notifications
                                </h2>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-gray-800">
                                            Email Notifications
                                        </span>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={emailNotifications}
                                            onClick={() =>
                                                handleToggleSetting(
                                                    'email_notifications',
                                                    !emailNotifications,
                                                    setEmailNotifications
                                                )
                                            }
                                            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                                emailNotifications ? 'bg-[#4a1516]' : 'bg-gray-200'
                                            }`}
                                        >
                                            <span
                                                className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                                                    emailNotifications ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-gray-800">
                                            Push Notifications
                                        </span>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={pushNotifications}
                                            onClick={() =>
                                                handleToggleSetting(
                                                    'push_notifications',
                                                    !pushNotifications,
                                                    setPushNotifications
                                                )
                                            }
                                            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                                pushNotifications ? 'bg-[#4a1516]' : 'bg-gray-200'
                                            }`}
                                        >
                                            <span
                                                className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                                                    pushNotifications ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-gray-800">
                                            SMS Alerts
                                        </span>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={smsAlerts}
                                            onClick={() =>
                                                handleToggleSetting(
                                                    'sms_alerts',
                                                    !smsAlerts,
                                                    setSmsAlerts
                                                )
                                            }
                                            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                                smsAlerts ? 'bg-[#4a1516]' : 'bg-gray-200'
                                            }`}
                                        >
                                            <span
                                                className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                                                    smsAlerts ? 'translate-x-5' : 'translate-x-0'
                                                }`}
                                            />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Change Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-[#e6dcd8] max-w-md w-full p-6 shadow-xl">
                        <h3 className="text-lg font-bold text-[#4a1516] mb-1">Change Password</h3>
                        <p className="text-xs text-gray-500 mb-4">
                            Enter your current password and choose a new password (min 8 characters).
                        </p>

                        {passwordError && (
                            <div className="p-2.5 mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                                {passwordError}
                            </div>
                        )}

                        <form onSubmit={handleChangePassword} className="space-y-3.5">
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
                                    {passwordLoading ? 'Updating...' : 'Update Password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminProfile;


// 