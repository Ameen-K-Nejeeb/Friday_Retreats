from django.contrib import admin
from .models import Hotel, HotelImage, InventoryAdjustmentLog, RoomInventory, RoomType

admin.site.register(Hotel)
admin.site.register(HotelImage)
admin.site.register(RoomType)
admin.site.register(RoomInventory)
admin.site.register(InventoryAdjustmentLog)