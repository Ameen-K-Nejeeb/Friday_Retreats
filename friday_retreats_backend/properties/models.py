from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Hotel(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    tagline = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, default='')
    location = models.CharField(max_length=200)
    address = models.TextField(blank=True, default='')
    city = models.CharField(max_length=100, blank=True, default='')
    state = models.CharField(max_length=100, blank=True, default='Kerala')
    pincode = models.CharField(max_length=20, blank=True, default='')
    map_coordinates = models.CharField(max_length=255, blank=True, default='')
    contact_email = models.EmailField(blank=True, default='')
    contact_phone = models.CharField(max_length=20, blank=True, default='')
    star_rating = models.PositiveSmallIntegerField(default=4)
    check_in_time = models.TimeField(default='14:00')
    check_out_time = models.TimeField(default='11:00')
    amenities = models.JSONField(default=list, blank=True)
    cover_image = models.ImageField(upload_to='properties/covers/', null=True, blank=True)

    manager = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_hotel',
        limit_choices_to={'role': 'HOTEL_STAFF'},
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name) or 'property'
            slug = base_slug
            counter = 1
            while Hotel.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.location})"


class HotelImage(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='gallery')
    image = models.ImageField(upload_to='properties/gallery/')
    caption = models.CharField(max_length=150, blank=True, default='')
    is_featured = models.BooleanField(default=False)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-is_featured', '-uploaded_at']


class CustomAmenity(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='custom_amenities')
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=60, default='Room Features')
    description = models.TextField(blank=True, default='')
    icon = models.CharField(max_length=50, default='sparkles')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        unique_together = ('hotel', 'name')


class RoomType(models.Model):
    CATEGORY_CHOICES = [
        ('Standard', 'Standard'),
        ('Deluxe', 'Deluxe'),
        ('Suite', 'Suite'),
        ('Premium', 'Premium Type'),
        ('Penthouse', 'Penthouse'),
    ]

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='room_types')
    name = models.CharField(max_length=120)
    room_category = models.CharField(max_length=40, choices=CATEGORY_CHOICES, default='Standard')
    description = models.TextField(blank=True, default='')
    bed_type = models.CharField(max_length=60, default='King Bed')
    num_beds = models.PositiveSmallIntegerField(default=1)
    room_size_sqft = models.PositiveIntegerField(default=450)
    max_adults = models.PositiveSmallIntegerField(default=2)
    max_children = models.PositiveSmallIntegerField(default=1)
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_rooms = models.PositiveIntegerField(default=1)
    amenities = models.JSONField(default=list, blank=True)
    image = models.ImageField(upload_to='properties/rooms/', null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['base_price', 'name']
        unique_together = ('hotel', 'name')

    def __str__(self):
        return f"{self.hotel.name} - {self.name}"


class RoomInventory(models.Model):
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='daily_inventories')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, related_name='daily_inventories')
    date = models.DateField()
    booked_rooms = models.PositiveIntegerField(default=0)
    blocked_rooms = models.PositiveIntegerField(default=0)
    block_reason = models.CharField(max_length=255, blank=True, default='')
    price_override = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['date', 'room_type__name']
        unique_together = ('room_type', 'date')

    @property
    def available_rooms(self):
        return max(0, self.room_type.total_rooms - self.booked_rooms - self.blocked_rooms)


class InventoryAdjustmentLog(models.Model):
    ADJUSTMENT_TYPES = [
        ('TOTAL_INVENTORY', 'Total Physical Inventory'),
        ('AVAILABILITY_BLOCK', 'Daily Availability Block'),
    ]

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='adjustment_logs')
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE, related_name='adjustment_logs')
    adjustment_type = models.CharField(max_length=30, choices=ADJUSTMENT_TYPES, default='TOTAL_INVENTORY')
    date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    previous_value = models.IntegerField(default=0)
    new_value = models.IntegerField(default=0)
    reason = models.CharField(max_length=150, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    adjusted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    @property
    def reference_code(self):
        prefix = 'INV' if self.adjustment_type == 'TOTAL_INVENTORY' else 'BLK'
        return f"{prefix}-{1000 + self.id}"


DailyInventory = RoomInventory