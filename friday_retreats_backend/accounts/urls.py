from django.urls import path
from .views import (
    AdminChangePasswordView,
    AdminDashboardOverviewView,
    AdminDeleteUserView,
    AdminInviteStaffView,
    AdminPermissionListView,
    AdminProfileView,
    AdminResendInviteView,
    AdminRoleDetailView,
    AdminRoleListCreateView,
    AdminUserDetailView,
    AdminUserListView,
    CustomTokenObtainView,
    ForgotPasswordView,
    GoogleAuthView,
    HotelDashboardOverviewView,
    RegisterUserView,
    ResendOTPView,
    ResetPasswordView,
    SendPhoneOTPView,
    SetInvitedPasswordView,
    StaffDashboardOverviewView,
    ToggleUserStatusView,
    UserChangePasswordView,
    UserProfileView,
    VerifyOTPView,
    VerifyPhoneOTPView,
    StaffProfileView,
    StaffChangePasswordView,
    HotelProfileView,
)

urlpatterns = [
    # Authentication, Registration & OTP
    path('login/', CustomTokenObtainView.as_view(), name='user_login'),
    path('register/', RegisterUserView.as_view(), name='user_register'),
    path('verify-otp/', VerifyOTPView.as_view(), name='verify_otp'),
    path('resend-otp/', ResendOTPView.as_view(), name='resend_otp'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='forgot-password'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset-password'),
    path('google-auth/', GoogleAuthView.as_view(), name='google-auth'),

    # Customer Mobile Verification & Profile
    path('phone/send-otp/', SendPhoneOTPView.as_view(), name='send-phone-otp'),
    path('phone/verify-otp/', VerifyPhoneOTPView.as_view(), name='verify-phone-otp'),
    path('user/profile/', UserProfileView.as_view(), name='user-profile'),
    path('user/profile/change-password/', UserChangePasswordView.as_view(), name='user-change-password'),

    # Admin Profile & Dashboard
    path('admin/dashboard/overview/', AdminDashboardOverviewView.as_view(), name='admin-dashboard-overview'),
    path('admin/profile/', AdminProfileView.as_view(), name='admin-profile'),
    path('admin/profile/change-password/', AdminChangePasswordView.as_view(), name='admin-change-password'),

    # Admin User & Staff Management
    path('admin/users/', AdminUserListView.as_view(), name='admin_user_list'),
    path('admin/users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('admin/users/<int:pk>/toggle-status/', ToggleUserStatusView.as_view(), name='toggle_user_status'),
    path('admin/users/<int:pk>/delete/', AdminDeleteUserView.as_view(), name='admin-delete-user'),
    path('admin/staff/invite/', AdminInviteStaffView.as_view(), name='admin-invite-staff'),
    path('admin/staff/<int:pk>/resend-invite/', AdminResendInviteView.as_view(), name='admin-resend-invite'),
    path('set-password/', SetInvitedPasswordView.as_view(), name='set-invited-password'),

    # RBAC (Roles & Permissions)
    path('admin/permissions/', AdminPermissionListView.as_view(), name='admin-permissions-list'),
    path('admin/roles/', AdminRoleListCreateView.as_view(), name='admin-roles-list-create'),
    path('admin/roles/<int:pk>/', AdminRoleDetailView.as_view(), name='admin-role-detail'),

    # Staff Staff 
    path('staff/dashboard/overview/', StaffDashboardOverviewView.as_view(), name='staff-dashboard-overview'),
    path('staff/profile/', StaffProfileView.as_view(), name='staff-profile'),
    path('staff/profile/change-password/', StaffChangePasswordView.as_view(), name='staff-change-password'),

    # Hotel Staff
    path('hotel/dashboard/overview/', HotelDashboardOverviewView.as_view(), name='hotel-dashboard-overview'),
    path('hotel/profile/', HotelProfileView.as_view(), name='hotel-profile'),
]