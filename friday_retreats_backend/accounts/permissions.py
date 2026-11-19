from rest_framework.permissions import BasePermission
from .models import CustomUser

from rest_framework.permissions import BasePermission


class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == CustomUser.Role.ADMIN)

class IsStaffUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            request.user.role in [CustomUser.Role.ADMIN, CustomUser.Role.STAFF]
        )

class IsHotelStaffUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and 
            request.user.role in [CustomUser.Role.ADMIN, CustomUser.Role.HOTEL_STAFF]
        )


class IsAssignedHotelStaff(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.role == CustomUser.Role.ADMIN:
            return True

        if request.user.role == CustomUser.Role.HOTEL_STAFF:
            return obj.hotel_id == request.user.hotel_assignment_id
        
        return False






def HasModulePermission(perm_code):
    class _HasModulePermission(BasePermission):
        message = f"Missing required permission: {perm_code}"

        def has_permission(self, request, view):
            user = request.user
            if not user or not user.is_authenticated:
                return False
            return user.has_perm_code(perm_code)

    return _HasModulePermission