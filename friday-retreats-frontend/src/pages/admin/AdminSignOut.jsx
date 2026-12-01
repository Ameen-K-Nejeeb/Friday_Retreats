import React from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../features/auth/authSlice';

const AdminSignOut = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleCancel = () => {
        navigate(-1);
    };

    const handleConfirmSignOut = () => {
        dispatch(logout());
        navigate('/login', { replace: true });
    };

    return (
        <div className="flex-1 flex items-center justify-center bg-[#faf7f5] min-h-screen p-6">
            <div className="w-full max-w-md bg-[#fdfbf9] rounded-2xl border border-[#e6dcd8] p-8 shadow-sm text-center">
                {/* Sign Out Icon */}
                <div className="w-12 h-12 mx-auto mb-5 rounded-full bg-[#fdf2f2] text-[#5a1c1d] flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                    </svg>
                </div>

                {/* Title & Prompt */}
                <h1 className="text-xl font-bold text-[#4a1516] mb-2">
                    Sign Out
                </h1>

                <p className="text-[14px] font-medium text-gray-800 leading-relaxed mb-2">
                    Are you sure you want to sign out of the Friday Retreats Admin Portal?
                </p>

                <p className="text-[12px] text-gray-500 mb-7">
                    You will need to sign in again to access the admin portal.
                </p>

                {/* Cancel & Sign Out Buttons */}
                <div className="grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={handleCancel}
                        className="w-full py-2.5 px-4 text-[13px] font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl transition cursor-pointer"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleConfirmSignOut}
                        className="w-full py-2.5 px-4 text-[13px] font-semibold text-white bg-[#4a1516] hover:bg-[#380f10] rounded-xl transition cursor-pointer"
                    >
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdminSignOut;