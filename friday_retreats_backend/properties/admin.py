from django.contrib import admin
from .models import Hotel, HotelImage, InventoryAdjustmentLog, RoomInventory, RoomType
from .models import MealPlanTier, PackageItineraryDay, RetreatPackage

admin.site.register(Hotel)
admin.site.register(HotelImage)
admin.site.register(RoomType)
admin.site.register(RoomInventory)
admin.site.register(InventoryAdjustmentLog)


admin.site.register(RetreatPackage)
admin.site.register(MealPlanTier)
admin.site.register(PackageItineraryDay)