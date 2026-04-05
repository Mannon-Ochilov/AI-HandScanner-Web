from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from django.views.generic import TemplateView # index.html ni ochish uchun kerak

urlpatterns = [
    # 1. Django Admin paneli
    path('admin/', admin.site.urls),
    
    # 2. API yo'llari
    path('api/', include('api.urls')),
]

# 3. Media va Static fayllar yo'llari
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(r'^media/(?P<path>.*)$', serve, {'document_root': settings.MEDIA_ROOT}),
        re_path(r'^static/(?P<path>.*)$', serve, {'document_root': settings.STATIC_ROOT}),
    ]

# =========================================================================
# 4. REACT (SPA) UCHUN CATCH-ALL ROUTE (ENG OXIRIDA BO'LISHI SHART!)
# =========================================================================
# Yuqoridagi hech qaysi URL ga tushmasa, doim React ning index.html faylini qaytaradi.
urlpatterns += [
    re_path(r'^.*$', TemplateView.as_view(template_name='index.html')),
]