from django.urls import path
from .views import HotelBookingsListCreateView, HotelBookingStatusUpdateView

urlpatterns = [
    path('hotel/', HotelBookingsListCreateView.as_view(), name='hotel-bookings'),
    path('hotel/<int:pk>/status/', HotelBookingStatusUpdateView.as_view(), name='hotel-booking-status'),
]