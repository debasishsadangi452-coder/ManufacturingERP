from django.urls import path

from . import views

urlpatterns = [
    path("overview/", views.OverviewView.as_view()),
    path("sites/<int:pk>/", views.SiteDetailView.as_view()),
    path("transfers/", views.TransferListView.as_view()),
    path("transfers/<int:pk>/<str:action>/", views.TransferActionView.as_view()),
    path("instruments/", views.InstrumentListView.as_view()),
    path("instruments/<int:pk>/", views.InstrumentDetailView.as_view()),
    path("calibration-due/", views.CalibrationDueView.as_view()),
    path("forecast/", views.ForecastView.as_view()),
    path("quote-config/", views.QuoteConfigView.as_view()),
    path("rfq/", views.RFQView.as_view()),
    path("executive/", views.ExecutiveView.as_view()),
]
