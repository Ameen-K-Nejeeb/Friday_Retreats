import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';

const PublicRoute = () => {
    const { token, role, requiresPhoneVerification } = useSelector((state) => state.auth);

    if (token) {
        if (role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
        if (role === 'STAFF') return <Navigate to="/staff/dashboard" replace />;
        if (role === 'HOTEL_STAFF') return <Navigate to="/hotel/dashboard" replace />;
        if (requiresPhoneVerification) return <Outlet />;
        return <Navigate to="/home" replace />;
    }

    return <Outlet />;
};

export default PublicRoute;