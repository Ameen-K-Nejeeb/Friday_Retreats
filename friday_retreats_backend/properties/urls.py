from django.urls import path
from .views import (
    AvailableHotelManagersView,
    HotelDetailView,
    HotelListCreateView,
    MyHotelAdjustTotalInventoryView,
    MyHotelCustomAmenitiesView,
    MyHotelGalleryView,
    MyHotelInventoryHistoryDetailView,
    MyHotelInventoryHistoryView,
    MyHotelInventoryView,
    MyHotelRoomDetailView,
    MyHotelRoomListCreateView,
    MyHotelView,
    RetreatPackageDetailView,
    RetreatPackageListCreateView,
    RetreatPackageGalleryDeleteView,
    PublicHotelDetailView,
    PublicHotelListView,
    PublicPackageDetailView,
    PublicPackageListView,
)

urlpatterns = [
    path('', HotelListCreateView.as_view(), name='hotel-list-create'),
    path('available-managers/', AvailableHotelManagersView.as_view(), name='available-hotel-managers'),
    path('<int:pk>/', HotelDetailView.as_view(), name='hotel-detail'),

    path('my-property/', MyHotelView.as_view(), name='my-hotel'),
    path('my-property/gallery/', MyHotelGalleryView.as_view(), name='my-hotel-gallery'),
    path('my-property/gallery/<int:image_id>/', MyHotelGalleryView.as_view(), name='my-hotel-gallery-delete'),
    path('my-property/amenities/', MyHotelCustomAmenitiesView.as_view(), name='my-hotel-amenities'),
    path('my-property/amenities/<int:pk>/', MyHotelCustomAmenitiesView.as_view(), name='my-hotel-amenity-delete'),
    path('my-property/rooms/', MyHotelRoomListCreateView.as_view(), name='my-hotel-rooms'),
    path('my-property/rooms/<int:pk>/', MyHotelRoomDetailView.as_view(), name='my-hotel-room-detail'),
    path('my-property/inventory/', MyHotelInventoryView.as_view(), name='my-hotel-inventory'),
    path('my-property/inventory/adjust-total/', MyHotelAdjustTotalInventoryView.as_view(), name='my-hotel-adjust-total'),
    path('my-property/inventory/history/', MyHotelInventoryHistoryView.as_view(), name='my-hotel-inventory-history'),
    path('my-property/inventory/history/<int:pk>/', MyHotelInventoryHistoryDetailView.as_view(), name='my-hotel-inventory-history-detail'),

    path('packages/', RetreatPackageListCreateView.as_view(), name='retreat-package-list-create'),
    path('packages/<int:pk>/', RetreatPackageDetailView.as_view(), name='retreat-package-detail'),
    path( 'packages/<int:pk>/gallery/<int:image_id>/', RetreatPackageGalleryDeleteView.as_view(), name='retreat-package-gallery-delete',),

    path('public/hotels/', PublicHotelListView.as_view(), name='public-hotel-list'),
    path('public/hotels/<str:slug_or_id>/', PublicHotelDetailView.as_view(), name='public-hotel-detail'),
    path('public/packages/', PublicPackageListView.as_view(), name='public-package-list'),
    path('public/packages/<str:slug_or_id>/', PublicPackageDetailView.as_view(), name='public-package-detail'),
]