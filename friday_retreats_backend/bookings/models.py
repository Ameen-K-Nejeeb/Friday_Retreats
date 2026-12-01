from django.conf import settings
from django.db import models
from properties.models import Hotel, RoomType


# 1. Keep your original Booking model here (copy its exact fields from bookings/migrations/0001_initial.py)
class Booking(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings',
    )
    # ... keep all other original fields from bookings/migrations/0001_initial.py ...
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Booking #{self.id}"


# 2. Hotel Staff Portal Direct & External Bookings
class HotelBooking(models.Model):
    SOURCE_CHOICES = [
        ('FR_ONLINE', 'Friday Retreats'),
        ('WALK_IN', 'Walk-in'),
        ('PHONE', 'Phone'),
        ('OTHER', 'Other'),
    ]

    STATUS_CHOICES = [
        ('CONFIRMED', 'Confirmed'),
        ('CHECKED_IN', 'Checked In'),
        ('CHECKED_OUT', 'Checked Out'),
        ('CANCELLED', 'Cancelled'),
    ]

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='hotel_bookings')
    room_type = models.ForeignKey(RoomType, on_delete=models.PROTECT, related_name='bookings')
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='retreat_bookings',
    )

    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default='FR_ONLINE')
    guest_name = models.CharField(max_length=150)
    guest_email = models.EmailField(blank=True, default='')
    guest_phone = models.CharField(max_length=25, blank=True, default='')

    check_in = models.DateField()
    check_out = models.DateField()
    num_rooms = models.PositiveIntegerField(default=1)
    total_guests = models.PositiveIntegerField(default=2)
    nightly_rate = models.DecimalField(max_digits=10, decimal_places=2)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='CONFIRMED')
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_hotel_bookings',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def booking_code(self):
        prefix = 'FRB' if self.source == 'FR_ONLINE' else 'EXT'
        return f"{prefix}-{1000 + self.id}"

    @property
    def nights(self):
        return max(1, (self.check_out - self.check_in).days)