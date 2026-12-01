import json
from datetime import date
from rest_framework import serializers
from accounts.models import CustomUser
from .models import Hotel, HotelImage, InventoryAdjustmentLog, RoomInventory, RoomType


class JSONListField(serializers.Field):
    """Accepts either a Python list or a JSON/comma-separated string from FormData."""

    def to_representation(self, value):
        return value if isinstance(value, list) else []

    def to_internal_value(self, data):
        if isinstance(data, list):
            return [str(item).strip() for item in data if str(item).strip()]
        if isinstance(data, str):
            raw = data.strip()
            if not raw:
                return []
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    return [str(item).strip() for item in parsed if str(item).strip()]
            except json.JSONDecodeError:
                return [item.strip() for item in raw.split(',') if item.strip()]
        raise serializers.ValidationError("Amenities must be a list of strings.")


class HotelImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = HotelImage
        fields = ['id', 'image', 'image_url', 'caption', 'is_featured', 'uploaded_at']
        extra_kwargs = {'image': {'write_only': True}}

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image:
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return None


class RoomTypeSerializer(serializers.ModelSerializer):
    amenities = JSONListField(required=False, default=list)
    image_url = serializers.SerializerMethodField()
    available_today = serializers.SerializerMethodField()
    blocked_today = serializers.SerializerMethodField()

    class Meta:
        model = RoomType
        fields = [
            'id',
            'hotel',
            'name',
            'description',
            'bed_type',
            'room_size_sqft',
            'max_adults',
            'max_children',
            'base_price',
            'total_rooms',
            'available_today',
            'blocked_today',
            'amenities',
            'image',
            'image_url',
            'is_active',
            'created_at',
        ]
        read_only_fields = ['hotel', 'created_at']
        extra_kwargs = {'image': {'write_only': True, 'required': False}}

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image:
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return None

    def _today_inventory(self, obj):
        if not hasattr(obj, '_cached_today_inv'):
            obj._cached_today_inv = RoomInventory.objects.filter(
                room_type=obj, date=date.today()
            ).first()
        return obj._cached_today_inv

    def get_blocked_today(self, obj):
        inv = self._today_inventory(obj)
        return inv.blocked_rooms if inv else 0

    def get_available_today(self, obj):
        if not obj.is_active:
            return 0
        inv = self._today_inventory(obj)
        if inv:
            return inv.available_rooms
        return obj.total_rooms


class HotelSerializer(serializers.ModelSerializer):
    amenities = JSONListField(required=False, default=list)
    cover_image_url = serializers.SerializerMethodField()
    gallery = HotelImageSerializer(many=True, read_only=True)
    room_types = RoomTypeSerializer(many=True, read_only=True)

    manager_id = serializers.PrimaryKeyRelatedField(
        queryset=CustomUser.objects.filter(role='HOTEL_STAFF'),
        source='manager',
        allow_null=True,
        required=False,
    )
    manager_name = serializers.SerializerMethodField()
    manager_email = serializers.SerializerMethodField()

    total_room_types = serializers.SerializerMethodField()
    total_physical_rooms = serializers.SerializerMethodField()
    available_today = serializers.SerializerMethodField()
    blocked_today = serializers.SerializerMethodField()

    class Meta:
        model = Hotel
        fields = [
            'id',
            'name',
            'slug',
            'tagline',
            'description',
            'location',
            'address',
            'city',
            'state',
            'pincode',
            'contact_email',
            'contact_phone',
            'star_rating',
            'check_in_time',
            'check_out_time',
            'amenities',
            'cover_image',
            'cover_image_url',
            'manager_id',
            'manager_name',
            'manager_email',
            'is_active',
            'total_room_types',
            'total_physical_rooms',
            'available_today',
            'blocked_today',
            'gallery',
            'room_types',
            'created_at',
        ]
        read_only_fields = ['slug', 'created_at']
        extra_kwargs = {'cover_image': {'write_only': True, 'required': False}}

    def get_cover_image_url(self, obj):
        request = self.context.get('request')
        if obj.cover_image:
            return request.build_absolute_uri(obj.cover_image.url) if request else obj.cover_image.url
        return None

    def get_manager_name(self, obj):
        if not obj.manager:
            return ""
        return f"{obj.manager.first_name or ''} {obj.manager.last_name or ''}".strip() or obj.manager.email

    def get_manager_email(self, obj):
        return obj.manager.email if obj.manager else ""

    def get_total_room_types(self, obj):
        return obj.room_types.filter(is_active=True).count()

    def get_total_physical_rooms(self, obj):
        return sum(rt.total_rooms for rt in obj.room_types.filter(is_active=True))

    def get_blocked_today(self, obj):
        today_invs = RoomInventory.objects.filter(hotel=obj, date=date.today())
        return sum(inv.blocked_rooms for inv in today_invs)

    def get_available_today(self, obj):
        active_rooms = obj.room_types.filter(is_active=True)
        inv_map = {
            inv.room_type_id: inv
            for inv in RoomInventory.objects.filter(hotel=obj, date=date.today())
        }
        total_avail = 0
        for rt in active_rooms:
            inv = inv_map.get(rt.id)
            total_avail += inv.available_rooms if inv else rt.total_rooms
        return total_avail

    def _detach_previous_hotel(self, manager, current_instance=None):
        if manager:
            qs = Hotel.objects.filter(manager=manager)
            if current_instance:
                qs = qs.exclude(pk=current_instance.pk)
            qs.update(manager=None)

    def create(self, validated_data):
        manager = validated_data.get('manager')
        self._detach_previous_hotel(manager)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if 'manager' in validated_data:
            self._detach_previous_hotel(validated_data.get('manager'), current_instance=instance)
        return super().update(instance, validated_data)


class InventoryAdjustmentLogSerializer(serializers.ModelSerializer):
    room_type_name = serializers.CharField(source='room_type.name', read_only=True)
    adjusted_by_name = serializers.SerializerMethodField()

    class Meta:
        model = InventoryAdjustmentLog
        fields = [
            'id',
            'room_type',
            'room_type_name',
            'date',
            'previous_blocked',
            'new_blocked',
            'reason',
            'adjusted_by_name',
            'created_at',
        ]

    def get_adjusted_by_name(self, obj):
        if not obj.adjusted_by:
            return "System"
        return f"{obj.adjusted_by.first_name} {obj.adjusted_by.last_name}".strip() or obj.adjusted_by.email