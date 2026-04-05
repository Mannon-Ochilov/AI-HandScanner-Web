from django.contrib import admin
from django.utils.html import format_html
from .models import AnalysisResult

# Admin panelning asosiy sarlavhalarini o'zgartirish (Pro ko'rinish uchun)
admin.site.site_header = "AI HandScanner Boshqaruvi"
admin.site.site_title = "Scanner Admin"
admin.site.index_title = "Tizim boshqaruv paneliga xush kelibsiz"

@admin.register(AnalysisResult)
class AnalysisResultAdmin(admin.ModelAdmin):
    # Ro'yxatda nimalar ko'rinishi
    list_display = ('id', 'show_original_image_small', 'language', 'warnings_status', 'created_at')
    list_display_links = ('id', 'show_original_image_small')
    
    # Filtrlash va qidiruv
    list_filter = ('language', 'created_at')
    search_fields = ('id', 'warnings')
    date_hierarchy = 'created_at' # Tepada sana bo'yicha chiroyli filtr
    
    # Faqat o'qish uchun maydonlar (Tahrirlab bo'lmaydigan qismlar)
    readonly_fields = ('created_at', 'show_original_image_large', 'show_det_image_large', 'show_final_image_large')

    # Barcha ma'lumotlar va rasmlarni bitta blokda jamlash
    fieldsets = (
        ("Tahlil Ma'lumotlari va Natijalar", {
            'fields': (
                'language', 
                'warnings', 
                'created_at',
                'show_original_image_large', 
                'show_det_image_large', 
                'show_final_image_large'
            ),
            'classes': ('wide',),
        }),
    )

    # --- HTML YORDAMCHI FUNKSIYALAR ---

    def show_original_image_small(self, obj):
        if obj.original_image:
            return format_html('<img src="{}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);" />', obj.original_image.url)
        return "-"
    show_original_image_small.short_description = "Rasm"

    def show_original_image_large(self, obj):
        if obj.original_image:
            return format_html('<img src="{}" style="max-width: 400px; border-radius: 12px; border: 2px solid #ddd; margin-bottom: 10px;" />', obj.original_image.url)
        return "Rasm mavjud emas"
    show_original_image_large.short_description = "Asl Rasm"

    def show_det_image_large(self, obj):
        if obj.image_det:
            return format_html('<img src="{}" style="max-width: 400px; border-radius: 12px; border: 2px solid #3b82f6; margin-bottom: 10px;" />', obj.image_det.url)
        return "Kutilmoqda..."
    show_det_image_large.short_description = "YOLO (Detection)"

    def show_final_image_large(self, obj):
        if obj.image_final:
            return format_html('<img src="{}" style="max-width: 400px; border-radius: 12px; border: 2px solid #ec4899; margin-bottom: 10px;" />', obj.image_final.url)
        return "Kutilmoqda..."
    show_final_image_large.short_description = "AI Xulosasi (Final)"

    def warnings_status(self, obj):
        count = len(obj.warnings)
        if count == 0:
            return format_html('<span style="color: white; background-color: #10b981; padding: 4px 10px; border-radius: 12px; font-weight: bold; font-size: 12px;">Toza</span>')
        return format_html('<span style="color: white; background-color: #ef4444; padding: 4px 10px; border-radius: 12px; font-weight: bold; font-size: 12px;">{} ta nuqson</span>', count)
    warnings_status.short_description = "Holati"