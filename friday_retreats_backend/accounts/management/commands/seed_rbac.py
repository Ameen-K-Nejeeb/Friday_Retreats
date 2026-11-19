from django.core.management.base import BaseCommand
from accounts.models import CustomUser, Permission, StaffRole

PERMISSIONS_DATA = [
    # Hotel & Guest Operations
    ('hotel.checkin.view', 'View Guest Bookings', 'Access retreat guest lists, room bookings & arrivals.', 'hotel'),
    ('hotel.checkin.manage', 'Guest Check-In & Allotment', 'Issue digital access keys, update room status & baggage.', 'hotel'),
    ('hotel.reservation.modify', 'Modify Reservation Times', 'Reschedule guest arrival slots and log special requests.', 'hotel'),
    ('hotel.rooms.manage', 'Manage Rooms & Inventory', 'Create room types, update availability & block maintenance rooms.', 'hotel'),

    # Retreat Catalog & Packages
    ('catalog.packages.view', 'View Retreat Packages', 'Inspect itineraries, workshops, themes & inclusions.', 'catalog'),
    ('catalog.packages.manage', 'Create & Edit Packages', 'Build new retreat packages, pricing & schedules.', 'catalog'),
    ('catalog.amenity.fulfill', 'Fulfill Partner Amenities', 'Redeem spa vouchers, dinner reservations, and excursions.', 'catalog'),

    # Staff & Roster Management
    ('staff.directory.view', 'View Staff Directory', 'Search on-duty personnel, contact channels & departments.', 'staff'),
    ('staff.hotel_staff.manage', 'Invite & Manage Hotel Staff', 'Send onboarding invites and manage hotel staff accounts.', 'staff'),
    ('staff.customers.view', 'View Customer Profiles', 'Read-only access to customer contact info and booking history.', 'staff'),

    # Billing & Financials
    ('billing.invoices.view', 'View Invoices & Folios', 'Read-only access to guest itemized statements & tax receipts.', 'billing'),
    ('billing.refunds.process', 'Process Refunds & Incidentals', 'Authorize customer refunds, incidental charges & settlements.', 'billing'),
    ('billing.reports.export', 'Export Financial Reports', 'Generate end-of-retreat audits & CSV ledger files.', 'billing'),
]


class Command(BaseCommand):
    help = 'Seeds default RBAC permissions and standard system roles.'

    def handle(self, *args, **kwargs):
        perm_map = {}
        for code, name, desc, module in PERMISSIONS_DATA:
            perm, _ = Permission.objects.update_or_create(
                code=code,
                defaults={'name': name, 'description': desc, 'module': module},
            )
            perm_map[code] = perm

        # 1. Admin Role (All permissions)
        admin_role, _ = StaffRole.objects.update_or_create(
            name='Admin',
            defaults={
                'description': 'Full unrestricted access to all platform features and settings.',
                'base_role': 'ADMIN',
                'is_custom': False,
                'is_active': True,
            },
        )
        admin_role.permissions.set(perm_map.values())

        # 2. Operations Staff Role
        ops_codes = [
            'hotel.checkin.view',
            'catalog.packages.view',
            'catalog.packages.manage',
            'staff.directory.view',
            'staff.hotel_staff.manage',
            'staff.customers.view',
            'billing.invoices.view',
            'billing.refunds.process',
            'billing.reports.export',
        ]
        ops_role, _ = StaffRole.objects.update_or_create(
            name='Operations Staff',
            defaults={
                'description': 'Manage packages, bookings, hotel staff onboarding, and customer refunds.',
                'base_role': 'STAFF',
                'is_custom': False,
                'is_active': True,
            },
        )
        ops_role.permissions.set([perm_map[c] for c in ops_codes])

        # 3. Hotel Staff Role
        hotel_codes = [
            'hotel.checkin.view',
            'hotel.checkin.manage',
            'hotel.reservation.modify',
            'hotel.rooms.manage',
            'catalog.packages.view',
            'catalog.amenity.fulfill',
        ]
        hotel_role, _ = StaffRole.objects.update_or_create(
            name='Hotel Staff',
            defaults={
                'description': 'On-site hotel and partner staff managing rooms, inventory, and guest check-ins.',
                'base_role': 'HOTEL_STAFF',
                'is_custom': False,
                'is_active': True,
            },
        )
        hotel_role.permissions.set([perm_map[c] for c in hotel_codes])

        # Link existing staff users who don't have an assigned_role yet
        CustomUser.objects.filter(role='ADMIN', assigned_role__isnull=True).update(assigned_role=admin_role)
        CustomUser.objects.filter(role='STAFF', assigned_role__isnull=True).update(assigned_role=ops_role)
        CustomUser.objects.filter(role='HOTEL_STAFF', assigned_role__isnull=True).update(assigned_role=hotel_role)

        self.stdout.write(self.style.SUCCESS('RBAC permissions and standard roles seeded successfully.'))