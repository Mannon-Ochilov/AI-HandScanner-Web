from django.urls import path
from .views import AnalyzeHandView

urlpatterns = [
    path('analyze/', AnalyzeHandView.as_view(), name='analyze_hand'),
]