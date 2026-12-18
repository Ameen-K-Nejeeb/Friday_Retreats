from rest_framework.permissions import BasePermission


class CanAccessHotelsModule(BasePermission):
    """
    Allows ADMIN, HOTEL_STAFF (scoped to their assigned hotel in views),
    and STAFF whose active role includes hotel, property, room, or inventory permissions.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        if user.role in ['ADMIN', 'HOTEL_STAFF'] or user.is_superuser:
            return True

        if user.role == 'STAFF':
            assigned_role = getattr(user, 'assigned_role', None)
            if not assigned_role:
                return True
            if not assigned_role.is_active:
                return False
            codes = [c.lower() for c in assigned_role.permissions.values_list('code', flat=True)]
            return any(
                kw in code
                for code in codes
                for kw in ('hotel', 'property', 'room', 'inventory')
            )

        return False



class CanAccessPackagesModule(BasePermission):
    """
    Allows ADMIN, superusers, and STAFF whose active StaffRole includes 'package' permissions.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False

        if user.role == 'ADMIN' or user.is_superuser:
            return True

        if user.role == 'STAFF':
            assigned_role = getattr(user, 'assigned_role', None)
            if not assigned_role:
                return True
            if not assigned_role.is_active:
                return False
            codes = [c.lower() for c in assigned_role.permissions.values_list('code', flat=True)]
            return any('package' in code for code in codes)

        return False