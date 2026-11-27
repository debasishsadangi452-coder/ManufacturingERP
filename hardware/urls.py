from django.urls import path

from . import views

urlpatterns = [
    path("serials/", views.SerialListView.as_view()),
    path("returns/", views.ReturnListView.as_view()),
    path("returns/<int:pk>/<str:action>/", views.ReturnActionView.as_view()),
    path("prices/", views.PriceListView.as_view()),
    path("invoices/", views.InvoiceListView.as_view()),
    path("invoices/<int:pk>/document/", views.InvoiceDocumentView.as_view()),
]
