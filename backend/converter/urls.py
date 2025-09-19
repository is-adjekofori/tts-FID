from django.urls import path
from .views import convert_text_to_speech

urlpatterns = [
    path('convert/', convert_text_to_speech, name='convert_text_to_speech'),
]
