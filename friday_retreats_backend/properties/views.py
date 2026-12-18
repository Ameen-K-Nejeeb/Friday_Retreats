from datetime import date, datetime, timedelta
import json

from django.db import models, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import CustomUser
from .models import (
    CustomAmenity,
    Hotel,
    HotelImage,
    InventoryAdjustmentLog,
    MealPlanTier,
    PackageItineraryDay,
    RetreatPackage,
    RetreatPackageImage,
    RoomInventory,
    RoomType,
)
from .permissions import CanAccessHotelsModule, CanAccessPackagesModule
from .serializers import (
    CustomAmenitySerializer,
    HotelImageSerializer,
    HotelSerializer,
    InventoryAdjustmentLogSerializer,
    RetreatPackageSerializer,
    RoomTypeSerializer,
)


class HotelListCreateView(APIView):
    permission_classes = [IsAuthenticated, CanAccessHotelsModule]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        if request.user.role == 'HOTEL_STAFF':
            hotels = Hotel.objects.filter(manager=request.user).prefetch_related(
                'room_types', 'gallery', 'custom_amenities'
            )
        else:
            hotels = (
                Hotel.objects.select_related('manager')
                .prefetch_related('room_types', 'gallery', 'custom_amenities')
                .all()
            )

        search = request.query_params.get('search', '').strip()
        if search:
            hotels = hotels.filter(
                models.Q(name__icontains=search)
                | models.Q(location__icontains=search)
                | models.Q(city__icontains=search)
            )

        serializer = HotelSerializer(hotels, many=True, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        if request.user.role not in ['ADMIN', 'STAFF']:
            return Response(
                {"error": "Only Admin or Operations Staff can create properties."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = HotelSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        hotel = serializer.save()
        return Response(
            HotelSerializer(hotel, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class HotelDetailView(APIView):
    permission_classes = [IsAuthenticated, CanAccessHotelsModule]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        hotel = get_object_or_404(Hotel, pk=pk)
        if request.user.role == 'HOTEL_STAFF' and hotel.manager_id != request.user.id:
            return Response({"error": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

        return Response(
            HotelSerializer(hotel, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request, pk):
        hotel = get_object_or_404(Hotel, pk=pk)
        if request.user.role == 'HOTEL_STAFF' and hotel.manager_id != request.user.id:
            return Response({"error": "Access denied."}, status=status.HTTP_403_FORBIDDEN)

        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        if request.user.role == 'HOTEL_STAFF':
            data.pop('manager_id', None)
            data.pop('is_active', None)

        serializer = HotelSerializer(hotel, data=data, partial=True, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        updated = serializer.save()
        return Response(
            HotelSerializer(updated, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Only Admin can delete a hotel property."},
                status=status.HTTP_403_FORBIDDEN,
            )
        hotel = get_object_or_404(Hotel, pk=pk)
        hotel.delete()
        return Response({"message": "Property deleted successfully."}, status=status.HTTP_200_OK)


class AvailableHotelManagersView(APIView):
    permission_classes = [IsAuthenticated, CanAccessHotelsModule]

    def get(self, request):
        managers = CustomUser.objects.filter(role='HOTEL_STAFF').select_related('assigned_hotel')
        payload = []
        for m in managers:
            full_name = f"{m.first_name or ''} {m.last_name or ''}".strip() or m.email
            assigned = getattr(m, 'assigned_hotel', None)
            payload.append({
                "id": m.id,
                "full_name": full_name,
                "email": m.email,
                "is_active": m.is_active,
                "assigned_hotel_id": assigned.id if assigned else None,
                "assigned_hotel_name": assigned.name if assigned else None,
            })
        return Response(payload, status=status.HTTP_200_OK)


class MyHotelView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        if request.user.role != 'HOTEL_STAFF':
            return Response({"error": "Hotel staff account required."}, status=status.HTTP_403_FORBIDDEN)

        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response(
                {
                    "assigned": False,
                    "message": "No property has been assigned to your account yet. Contact Operations or Admin.",
                },
                status=status.HTTP_200_OK,
            )

        data = HotelSerializer(hotel, context={'request': request}).data
        data["assigned"] = True
        return Response(data, status=status.HTTP_200_OK)

    def patch(self, request):
        if request.user.role != 'HOTEL_STAFF':
            return Response({"error": "Hotel staff account required."}, status=status.HTTP_403_FORBIDDEN)

        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned to your account."}, status=status.HTTP_404_NOT_FOUND)

        data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
        data.pop('manager_id', None)
        data.pop('is_active', None)

        serializer = HotelSerializer(hotel, data=data, partial=True, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        updated = serializer.save()
        payload = HotelSerializer(updated, context={'request': request}).data
        payload["assigned"] = True
        return Response(payload, status=status.HTTP_200_OK)


class MyHotelGalleryView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        if 'image' not in request.FILES:
            return Response({"error": "Please select an image to upload."}, status=status.HTTP_400_BAD_REQUEST)

        photo = HotelImage.objects.create(
            hotel=hotel,
            image=request.FILES['image'],
            caption=str(request.data.get('caption', '')).strip(),
            is_featured=str(request.data.get('is_featured', '')).lower() in ['true', '1'],
        )
        return Response(
            HotelImageSerializer(photo, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    def delete(self, request, image_id):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        photo = get_object_or_404(HotelImage, pk=image_id, hotel=hotel)
        if photo.image:
            photo.image.delete(save=False)
        photo.delete()
        return Response({"message": "Photo deleted."}, status=status.HTTP_200_OK)


class MyHotelCustomAmenitiesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        amenities = hotel.custom_amenities.all()
        return Response(CustomAmenitySerializer(amenities, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        serializer = CustomAmenitySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        amenity = serializer.save(hotel=hotel)
        return Response(CustomAmenitySerializer(amenity).data, status=status.HTTP_201_CREATED)

    def delete(self, request, pk):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        amenity = get_object_or_404(CustomAmenity, pk=pk, hotel=hotel)
        amenity.delete()
        return Response({"message": "Custom amenity deleted."}, status=status.HTTP_200_OK)


class MyHotelRoomListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        rooms = hotel.room_types.all()
        return Response(
            RoomTypeSerializer(rooms, many=True, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        serializer = RoomTypeSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        room = serializer.save(hotel=hotel)
        if room.total_rooms > 0:
            InventoryAdjustmentLog.objects.create(
                hotel=hotel,
                room_type=room,
                adjustment_type='TOTAL_INVENTORY',
                date=date.today(),
                previous_value=0,
                new_value=room.total_rooms,
                reason='Initial Inventory',
                notes=f'Created room type "{room.name}" with {room.total_rooms} rooms.',
                adjusted_by=request.user,
            )

        return Response(
            RoomTypeSerializer(room, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class MyHotelRoomDetailView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def patch(self, request, pk):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        room = get_object_or_404(RoomType, pk=pk, hotel=hotel)
        prev_total = room.total_rooms
        serializer = RoomTypeSerializer(room, data=request.data, partial=True, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        updated = serializer.save()
        if updated.total_rooms != prev_total:
            InventoryAdjustmentLog.objects.create(
                hotel=hotel,
                room_type=updated,
                adjustment_type='TOTAL_INVENTORY',
                date=date.today(),
                previous_value=prev_total,
                new_value=updated.total_rooms,
                reason='New Rooms Added' if updated.total_rooms > prev_total else 'Rooms Permanently Removed',
                notes=str(request.data.get('notes', '')).strip(),
                adjusted_by=request.user,
            )

        return Response(
            RoomTypeSerializer(updated, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        room = get_object_or_404(RoomType, pk=pk, hotel=hotel)
        room.delete()
        return Response({"message": "Room type removed."}, status=status.HTTP_200_OK)


class MyHotelAdjustTotalInventoryView(APIView):
    """Matches Figma 'Adjust Room Inventory' screen (changes physical room count with audit trail)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        room_type_id = request.data.get('room_type_id')
        new_total = request.data.get('new_total_inventory')
        reason = str(request.data.get('reason', 'Inventory Adjustment')).strip()
        notes = str(request.data.get('notes', '')).strip()

        room = get_object_or_404(RoomType, pk=room_type_id, hotel=hotel)

        try:
            new_total_int = int(new_total)
            if new_total_int < 0:
                raise ValueError()
        except (ValueError, TypeError):
            return Response(
                {"error": "New total inventory must be a valid non-negative number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        future_invs = RoomInventory.objects.filter(room_type=room, date__gte=date.today())
        min_allowed = max(((inv.booked_rooms + inv.blocked_rooms) for inv in future_invs), default=0)

        if new_total_int < min_allowed:
            return Response(
                {
                    "error": (
                        f"Minimum Allowed Inventory is {min_allowed} "
                        f"(sum of currently booked and blocked rooms)."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        prev_total = room.total_rooms
        room.total_rooms = new_total_int
        room.save(update_fields=['total_rooms', 'updated_at'])

        log = InventoryAdjustmentLog.objects.create(
            hotel=hotel,
            room_type=room,
            adjustment_type='TOTAL_INVENTORY',
            date=date.today(),
            previous_value=prev_total,
            new_value=new_total_int,
            reason=reason,
            notes=notes,
            adjusted_by=request.user,
        )

        return Response(
            {
                "message": f"Updated {room.name} total inventory from {prev_total} to {new_total_int}.",
                "log": InventoryAdjustmentLogSerializer(log).data,
            },
            status=status.HTTP_200_OK,
        )


class MyHotelInventoryHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        logs = hotel.adjustment_logs.select_related('room_type', 'adjusted_by').all()

        room_type_id = request.query_params.get('room_type_id')
        reason = request.query_params.get('reason', '').strip()
        adj_type = request.query_params.get('adjustment_type', '').strip()
        start_date = request.query_params.get('start_date', '').strip()
        end_date = request.query_params.get('end_date', '').strip()

        if room_type_id:
            logs = logs.filter(room_type_id=room_type_id)
        if reason:
            logs = logs.filter(reason__icontains=reason)
        if adj_type:
            logs = logs.filter(adjustment_type=adj_type)
        if start_date:
            logs = logs.filter(date__gte=start_date)
        if end_date:
            logs = logs.filter(date__lte=end_date)

        return Response(
            InventoryAdjustmentLogSerializer(logs, many=True).data,
            status=status.HTTP_200_OK,
        )


class MyHotelInventoryHistoryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        log = get_object_or_404(InventoryAdjustmentLog, pk=pk, hotel=hotel)
        return Response(InventoryAdjustmentLogSerializer(log).data, status=status.HTTP_200_OK)


class MyHotelInventoryView(APIView):
    """Daily availability & block matrix (supports Week/Month views & Block Room Availability)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        start_str = request.query_params.get('start_date')
        try:
            start_date = (
                datetime.strptime(start_str, "%Y-%m-%d").date()
                if start_str
                else date.today()
            )
        except ValueError:
            return Response(
                {"error": "Invalid start_date format. Use YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            raw_days = int(request.query_params.get('days', 7))
        except (ValueError, TypeError):
            raw_days = 7

        days = min(max(raw_days, 1), 42)
        date_list = [start_date + timedelta(days=i) for i in range(days)]
        end_date = date_list[-1]

        room_types = hotel.room_types.filter(is_active=True)
        existing_invs = RoomInventory.objects.filter(
            hotel=hotel,
            date__range=(start_date, end_date),
        )
        inv_lookup = {(inv.room_type_id, inv.date): inv for inv in existing_invs}

        matrix = []
        for rt in room_types:
            daily_rows = []
            for d in date_list:
                inv = inv_lookup.get((rt.id, d))
                booked = inv.booked_rooms if inv else 0
                blocked = inv.blocked_rooms if inv else 0
                available = max(0, rt.total_rooms - booked - blocked)
                daily_rows.append({
                    "date": d.strftime("%Y-%m-%d"),
                    "total_rooms": rt.total_rooms,
                    "booked_rooms": booked,
                    "blocked_rooms": blocked,
                    "available_rooms": available,
                    "block_reason": inv.block_reason if inv else "",
                    "price": (
                        str(inv.price_override)
                        if (inv and inv.price_override is not None)
                        else str(rt.base_price)
                    ),
                })

            matrix.append({
                "room_type_id": rt.id,
                "room_type_name": rt.name,
                "room_category": rt.room_category,
                "base_price": str(rt.base_price),
                "total_rooms": rt.total_rooms,
                "days": daily_rows,
            })

        return Response(
            {
                "hotel_name": hotel.name,
                "start_date": start_date.strftime("%Y-%m-%d"),
                "end_date": end_date.strftime("%Y-%m-%d"),
                "dates": [d.strftime("%Y-%m-%d") for d in date_list],
                "matrix": matrix,
            },
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        room_type_id = request.data.get('room_type_id')
        start_str = request.data.get('start_date') or request.data.get('date')
        end_str = request.data.get('end_date') or start_str
        blocked_rooms = request.data.get('blocked_rooms', 0)
        block_reason = str(request.data.get('block_reason', 'Maintenance')).strip()
        notes = str(request.data.get('notes', '')).strip()
        price_override = request.data.get('price_override', None)

        room_type = get_object_or_404(RoomType, pk=room_type_id, hotel=hotel)

        try:
            start_date = datetime.strptime(str(start_str), "%Y-%m-%d").date()
            end_date = datetime.strptime(str(end_str), "%Y-%m-%d").date()
        except (ValueError, TypeError):
            return Response(
                {"error": "Valid start_date and end_date (YYYY-MM-DD) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if end_date < start_date or (end_date - start_date).days > 60:
            return Response(
                {"error": "Date range must be valid and 60 days or fewer."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            blocked_int = int(blocked_rooms)
            if blocked_int < 0:
                raise ValueError()
        except (ValueError, TypeError):
            return Response(
                {"error": "Blocked rooms must be a non-negative integer."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            num_days = (end_date - start_date).days + 1
            first_prev = 0
            for offset in range(num_days):
                target_date = start_date + timedelta(days=offset)
                inv, _ = RoomInventory.objects.get_or_create(
                    hotel=hotel,
                    room_type=room_type,
                    date=target_date,
                    defaults={'booked_rooms': 0, 'blocked_rooms': 0},
                )
                if offset == 0:
                    first_prev = inv.blocked_rooms

                if blocked_int + inv.booked_rooms > room_type.total_rooms:
                    return Response(
                        {
                            "error": (
                                f"Cannot block {blocked_int} rooms on {target_date}: "
                                f"{inv.booked_rooms} already booked out of {room_type.total_rooms} total."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                inv.blocked_rooms = blocked_int
                inv.block_reason = block_reason if blocked_int > 0 else ""
                if price_override is not None:
                    inv.price_override = (
                        price_override if str(price_override).strip() != "" else None
                    )
                inv.updated_by = request.user
                inv.save()

            InventoryAdjustmentLog.objects.create(
                hotel=hotel,
                room_type=room_type,
                adjustment_type='AVAILABILITY_BLOCK',
                date=start_date,
                end_date=end_date,
                previous_value=first_prev,
                new_value=blocked_int,
                reason=block_reason or 'Maintenance',
                notes=notes,
                adjusted_by=request.user,
            )

        return Response(
            {"message": f"Availability block updated for {room_type.name} ({num_days} day(s))."},
            status=status.HTTP_200_OK,
        )


def _sync_package_nested(package, raw_meal_plans, raw_itinerary):
    if raw_meal_plans is not None:
        plans = json.loads(raw_meal_plans) if isinstance(raw_meal_plans, str) else raw_meal_plans
        if isinstance(plans, list):
            package.meal_plans.all().delete()
            for idx, item in enumerate(plans):
                MealPlanTier.objects.create(
                    package=package,
                    code=str(item.get('code', 'CP')).upper()[:10],
                    label=str(item.get('label', '')).strip() or f"Tier {idx + 1}",
                    description=str(item.get('description', '')).strip(),
                    price_per_person_per_night=item.get('price_per_person_per_night') or 0,
                    is_default=bool(item.get('is_default', idx == 0)),
                )

    if raw_itinerary is not None:
        days = json.loads(raw_itinerary) if isinstance(raw_itinerary, str) else raw_itinerary
        if isinstance(days, list):
            package.itinerary.all().delete()
            for idx, d in enumerate(days):
                acts = d.get('activities', [])
                if isinstance(acts, str):
                    acts = [a.strip() for a in acts.split(',') if a.strip()]
                PackageItineraryDay.objects.create(
                    package=package,
                    day_number=int(d.get('day_number') or (idx + 1)),
                    title=str(d.get('title', '')).strip() or f"Day {idx + 1}",
                    description=str(d.get('description', '')).strip(),
                    activities=acts if isinstance(acts, list) else [],
                )


def _save_package_gallery_files(package, files):
    for f in files or []:
        RetreatPackageImage.objects.create(package=package, image=f)


class RetreatPackageListCreateView(APIView):
    permission_classes = [IsAuthenticated, CanAccessPackagesModule]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = (
            RetreatPackage.objects.select_related('hotel', 'default_room_type')
            .prefetch_related('meal_plans', 'itinerary', 'gallery')
        )
        search = request.query_params.get('search', '').strip()
        hotel_id = request.query_params.get('hotel_id', '').strip()
        category = request.query_params.get('category', '').strip()

        if search:
            qs = qs.filter(
                models.Q(title__icontains=search)
                | models.Q(hotel__name__icontains=search)
                | models.Q(hotel__location__icontains=search)
            )
        if hotel_id:
            qs = qs.filter(hotel_id=hotel_id)
        if category:
            qs = qs.filter(category=category)

        return Response(
            RetreatPackageSerializer(qs, many=True, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        serializer = RetreatPackageSerializer(data=request.data, context={'request': request})
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            package = serializer.save(created_by=request.user)
            _sync_package_nested(
                package,
                request.data.get('meal_plans'),
                request.data.get('itinerary'),
            )
            _save_package_gallery_files(package, request.FILES.getlist('gallery_images'))

        return Response(
            RetreatPackageSerializer(package, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class RetreatPackageDetailView(APIView):
    permission_classes = [IsAuthenticated, CanAccessPackagesModule]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        package = get_object_or_404(RetreatPackage, pk=pk)
        return Response(
            RetreatPackageSerializer(package, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request, pk):
        package = get_object_or_404(RetreatPackage, pk=pk)
        serializer = RetreatPackageSerializer(
            package, data=request.data, partial=True, context={'request': request}
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            updated = serializer.save()
            _sync_package_nested(
                updated,
                request.data.get('meal_plans'),
                request.data.get('itinerary'),
            )
            _save_package_gallery_files(updated, request.FILES.getlist('gallery_images'))

        return Response(
            RetreatPackageSerializer(updated, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response(
                {"error": "Only Admin can delete retreat packages."},
                status=status.HTTP_403_FORBIDDEN,
            )
        package = get_object_or_404(RetreatPackage, pk=pk)
        package.delete()
        return Response({"message": "Retreat package deleted."}, status=status.HTTP_200_OK)


class RetreatPackageGalleryDeleteView(APIView):
    permission_classes = [IsAuthenticated, CanAccessPackagesModule]

    def delete(self, request, pk, image_id):
        package = get_object_or_404(RetreatPackage, pk=pk)
        photo = get_object_or_404(RetreatPackageImage, pk=image_id, package=package)
        if photo.image:
            photo.image.delete(save=False)
        photo.delete()
        return Response({"message": "Gallery image removed."}, status=status.HTTP_200_OK)


# Public Storefront Endpoints (Customer Discovery)
class PublicHotelListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        hotels = Hotel.objects.filter(is_active=True).prefetch_related('room_types', 'gallery')
        search = request.query_params.get('search', '').strip()
        location = request.query_params.get('location', '').strip()

        if search:
            hotels = hotels.filter(
                models.Q(name__icontains=search)
                | models.Q(location__icontains=search)
                | models.Q(tagline__icontains=search)
            )
        if location:
            hotels = hotels.filter(location__icontains=location)

        return Response(
            HotelSerializer(hotels, many=True, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicHotelDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug_or_id):
        if str(slug_or_id).isdigit():
            hotel = get_object_or_404(Hotel, pk=int(slug_or_id), is_active=True)
        else:
            hotel = get_object_or_404(Hotel, slug=slug_or_id, is_active=True)

        data = HotelSerializer(hotel, context={'request': request}).data
        data['packages'] = RetreatPackageSerializer(
            hotel.retreat_packages.filter(is_active=True).prefetch_related(
                'meal_plans', 'itinerary', 'gallery'
            ),
            many=True,
            context={'request': request},
        ).data
        return Response(data, status=status.HTTP_200_OK)


class PublicPackageListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        qs = (
            RetreatPackage.objects.filter(is_active=True, hotel__is_active=True)
            .select_related('hotel', 'default_room_type')
            .prefetch_related('meal_plans', 'itinerary', 'gallery')
        )
        search = request.query_params.get('search', '').strip()
        category = request.query_params.get('category', '').strip()
        featured = request.query_params.get('featured', '').strip().lower()

        if search:
            qs = qs.filter(
                models.Q(title__icontains=search)
                | models.Q(hotel__name__icontains=search)
                | models.Q(hotel__location__icontains=search)
            )
        if category and category != 'ALL':
            qs = qs.filter(category=category)
        if featured in ['true', '1']:
            qs = qs.filter(is_featured=True)

        return Response(
            RetreatPackageSerializer(qs, many=True, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicPackageDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug_or_id):
        if str(slug_or_id).isdigit():
            pkg = get_object_or_404(RetreatPackage, pk=int(slug_or_id), is_active=True)
        else:
            pkg = get_object_or_404(RetreatPackage, slug=slug_or_id, is_active=True)

        data = RetreatPackageSerializer(pkg, context={'request': request}).data
        data['hotel_rooms'] = RoomTypeSerializer(
            pkg.hotel.room_types.filter(is_active=True),
            many=True,
            context={'request': request},
        ).data
        return Response(data, status=status.HTTP_200_OK)