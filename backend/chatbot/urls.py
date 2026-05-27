from django.urls import path

from chatbot import views

urlpatterns = [
    path("project/<int:project_id>/", views.chat_history, name="chat-history"),
    path("project/<int:project_id>/send/", views.chat_send, name="chat-send"),
    path("project/<int:project_id>/clear/", views.chat_clear, name="chat-clear"),
]
