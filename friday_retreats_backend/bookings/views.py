from datetime import datetime, timedelta
from decimal import Decimal
from django.db import models, transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from properties.models import RoomInventory, RoomType
from .models import HotelBooking


def _serialize_booking(b):
    return {
        "id": b.id,
        "booking_code": b.booking_code,
        "source": b.source,
        "source_label": b.get_source_display(),
        "is_external": b.source != 'FR_ONLINE',
        "room_type_id": b.room_type_id,
        "room_type_name": b.room_type.name,
        "guest_name": b.guest_name,
        "guest_email": b.guest_email,
        "guest_phone": b.guest_phone,
        "check_in": b.check_in.strftime("%Y-%m-%d"),
        "check_out": b.check_out.strftime("%Y-%m-%d"),
        "nights": b.nights,
        "num_rooms": b.num_rooms,
        "total_guests": b.total_guests,
        "nightly_rate": str(b.nightly_rate),
        "total_amount": str(b.total_amount),
        "status": b.status,
        "status_label": b.get_status_display(),
        "notes": b.notes,
        "created_at": b.created_at,
    }


def _adjust_inventory_bookings(hotel, room_type, check_in, check_out, delta_rooms):
    num_nights = max(1, (check_out - check_in).days)
    for offset in range(num_nights):
        target_date = check_in + timedelta(days=offset)
        inv, _ = RoomInventory.objects.get_or_create(
            hotel=hotel,
            room_type=room_type,
            date=target_date,
            defaults={'booked_rooms': 0, 'blocked_rooms': 0},
        )
        if delta_rooms > 0 and (inv.booked_rooms + inv.blocked_rooms + delta_rooms > room_type.total_rooms):
            raise ValueError(
                f"Only {inv.available_rooms} room(s) available for {room_type.name} on {target_date}."
            )
        inv.booked_rooms = max(0, inv.booked_rooms + delta_rooms)
        inv.save(update_fields=['booked_rooms', 'updated_at'])


class HotelBookingsListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        qs = hotel.hotel_bookings.select_related('room_type').all()
        search = request.query_params.get('search', '').strip()
        source = request.query_params.get('source', '').strip()
        booking_status = request.query_params.get('status', '').strip()

        if search:
            qs = qs.filter(
                models.Q(guest_name__icontains=search)
                | models.Q(guest_phone__icontains=search)
                | models.Q(guest_email__icontains=search)
            )
        if source == 'EXTERNAL':
            qs = qs.exclude(source='FR_ONLINE')
        elif source:
            qs = qs.filter(source=source)
        if booking_status:
            qs = qs.filter(status=booking_status)

        return Response([_serialize_booking(b) for b in qs], status=status.HTTP_200_OK)

    def post(self, request):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        data = request.data
        room_type = get_object_or_404(RoomType, pk=data.get('room_type_id'), hotel=hotel)
        source = data.get('source', 'WALK_IN')
        if source not in ['FR_ONLINE', 'WALK_IN', 'PHONE', 'OTHER']:
            source = 'WALK_IN'

        guest_name = str(data.get('guest_name', '')).strip()
        if not guest_name:
            return Response({"error": "Guest name is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            check_in = datetime.strptime(str(data.get('check_in')), "%Y-%m-%d").date()
            check_out = datetime.strptime(str(data.get('check_out')), "%Y-%m-%d").date()
            num_rooms = int(data.get('num_rooms', 1))
            total_guests = int(data.get('total_guests', 2))
            if check_out <= check_in or num_rooms < 1:
                raise ValueError()
        except (ValueError, TypeError):
            return Response(
                {"error": "Valid check-in, check-out (after check-in), and room count are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        nights = (check_out - check_in).days
        nightly_rate = Decimal(str(room_type.base_price))
        total_amount = nightly_rate * num_rooms * nights

        try:
            with transaction.atomic():
                _adjust_inventory_bookings(hotel, room_type, check_in, check_out, num_rooms)
                booking = HotelBooking.objects.create(
                    hotel=hotel,
                    room_type=room_type,
                    source=source,
                    guest_name=guest_name,
                    guest_email=str(data.get('guest_email', '')).strip(),
                    guest_phone=str(data.get('guest_phone', '')).strip(),
                    check_in=check_in,
                    check_out=check_out,
                    num_rooms=num_rooms,
                    total_guests=total_guests,
                    nightly_rate=nightly_rate,
                    total_amount=total_amount,
                    status='CONFIRMED',
                    notes=str(data.get('notes', '')).strip(),
                    created_by=request.user,
                )
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(_serialize_booking(booking), status=status.HTTP_201_CREATED)


class HotelBookingStatusUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        hotel = getattr(request.user, 'assigned_hotel', None)
        if not hotel:
            return Response({"error": "No property assigned."}, status=status.HTTP_404_NOT_FOUND)

        booking = get_object_or_404(HotelBooking, pk=pk, hotel=hotel)
        new_status = request.data.get('status')
        if new_status not in ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED']:
            return Response({"error": "Invalid booking status."}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            if booking.status != 'CANCELLED' and new_status == 'CANCELLED':
                _adjust_inventory_bookings(
                    hotel, booking.room_type, booking.check_in, booking.check_out, -booking.num_rooms
                )
            booking.status = new_status
            booking.save(update_fields=['status', 'updated_at'])

        return Response(_serialize_booking(booking), status=status.HTTP_200_OK)