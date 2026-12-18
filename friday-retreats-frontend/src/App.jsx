import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import PublicRoute from './components/PublicRoute';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyEmailOtp from './pages/auth/VerifyEmailOtp';
import ForgotPassword from './pages/auth/ForgotPassword';
import SetPassword from './pages/auth/SetPassword';

import AdminLayout from './layouts/AdminLayout';
import AdminDashboard from './pages/admin/adminDashbord';
import AdminUsersList from './pages/admin/AdminUsersList';
import AdminUserDetail from './pages/admin/AdminUserDetail';
import AdminStaffManagement from './pages/admin/AdminStaffManagement';
import AdminInviteStaff from './pages/admin/AdminInviteStaff';
import AdminRolesPermissions from './pages/admin/AdminRolesPermissions';
import AdminRoleForm from './pages/admin/AdminRoleForm';

import StaffLayout from './layouts/StaffLayout';
import StaffDashboard from './pages/staff/StaffDashboard';
import StaffProfile from './pages/staff/StaffProfile';

import HotelLayout from './layouts/HotelLayout';

import AdminSignOut from './pages/admin/AdminSignOut';
import AdminProfile from './pages/admin/AdminProfile';
import AdminHotels from './pages/admin/AdminHotels';
import AdminHotelDetail from './pages/admin/AdminHotelDetail';

import UserLayout from './layouts/UserLayout';
import UserProfile from './pages/user/UserProfile';
import UserPackages from './pages/user/UserPackages';
import UserHotels from './pages/user/UserHotels';
import UserHotelDetail from './pages/user/UserHotelDetail';
import UserPackageDetail from './pages/user/UserPackageDetail';
import RetreatStayCustomizer from './pages/user/RetreatStayCustomizer';
import RetreatCheckout from './pages/user/RetreatCheckout';


import HotelDashboard from './pages/hotel/HotelDashboard';
import HotelBookings from './pages/hotel/HotelBookings';
import HotelNewBooking from './pages/hotel/HotelNewBooking';
import HotelRooms from './pages/hotel/HotelRooms';
import HotelInventory from './pages/hotel/HotelInventory';
import HotelAvailability from './pages/hotel/HotelAvailability';
import HotelMyHotel from './pages/hotel/HotelMyHotel';
import HotelAccount from './pages/hotel/HotelAccount';
import HotelSettings from './pages/hotel/HotelSettings';
import AdminPackages from './pages/admin/AdminPackages';
import RetreatPackageOverview from './pages/admin/RetreatPackageOverview';

function App() {
    return (
        <Router>
            <Routes>
                {/* Guest-Only Routes (Blocked when logged in) */}
                <Route element={<PublicRoute />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/verify-email-otp" element={<VerifyEmailOtp />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/set-password/:uid/:token" element={<SetPassword />} />
                    <Route path="/retreats/:slugOrId/checkout" element={<RetreatCheckout />} />
                </Route>

                {/* Top-Level Storefront Packages & Hotels Routes */}
                <Route path="/packages" element={<UserPackages />} />
                <Route path="/packages/:slugOrId" element={<UserPackageDetail />} />
                <Route path="/packages/:slugOrId/customize" element={<RetreatStayCustomizer />} />
                <Route path="/retreats" element={<UserPackages />} />
                <Route path="/retreats/:slugOrId" element={<UserPackageDetail />} />
                <Route path="/retreats/:slugOrId/customize" element={<RetreatStayCustomizer />} />
                <Route path="/hotels" element={<UserHotels />} />
                <Route path="/hotels/:slugOrId" element={<UserHotelDetail />} />

                {/* Admin Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="users" element={<AdminUsersList />} />
                        <Route path="users/:id" element={<AdminUserDetail />} />
                        <Route path="staff" element={<AdminStaffManagement />} />
                        <Route path="staff/invite" element={<AdminInviteStaff />} />
                        <Route path="roles" element={<AdminRolesPermissions />} />
                        <Route path="roles/create" element={<AdminRoleForm />} />
                        <Route path="roles/:id/edit" element={<AdminRoleForm />} />
                        <Route path="profile" element={<AdminProfile />} />
                        <Route path="sign-out" element={<AdminSignOut />} />
                        <Route path="hotels" element={<AdminHotels />} />
                        <Route path="hotels/:id" element={<AdminHotelDetail />} />
                        <Route path="packages" element={<AdminPackages />} />
                        <Route path="packages/:slugOrId" element={<RetreatPackageOverview />} />
                    </Route>
                </Route>

                {/* Staff Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['STAFF']} />}>
                    <Route path="/staff" element={<StaffLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<StaffDashboard />} />
                        <Route path="profile" element={<StaffProfile />} />
                        <Route path="hotels" element={<AdminHotels />} />
                        <Route path="hotels/:id" element={<AdminHotelDetail />} />
                        <Route path="packages" element={<AdminPackages />} />
                        <Route path="packages/:slugOrId" element={<RetreatPackageOverview />} />
                    </Route>
                </Route>

                {/* Hotel Staff Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['HOTEL_STAFF']} />}>
                    <Route path="/hotel" element={<HotelLayout />}>
                        <Route path="dashboard" element={<HotelDashboard />} />
                        <Route path="bookings" element={<HotelBookings />} />
                        <Route path="bookings/new" element={<HotelNewBooking />} />
                        <Route path="rooms" element={<HotelRooms />} />
                        <Route path="inventory" element={<HotelInventory />} />
                        <Route path="availability" element={<HotelAvailability />} />
                        <Route path="my-hotel" element={<HotelMyHotel />} />
                        <Route path="account" element={<HotelAccount />} />
                        <Route path="settings" element={<HotelSettings />} />
                    </Route>
                </Route>

                {/* User Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
                    <Route path="/home" element={<LandingPage />} />
                    <Route path="/account" element={<UserLayout />}>
                        <Route index element={<Navigate to="profile" replace />} />
                        <Route path="profile" element={<UserProfile />} />
                    </Route>
                </Route>

                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
}

export default App;