from django.urls import path

from . import views

urlpatterns = [
    path("overview/", views.OverviewView.as_view()),
    path("sites/", views.SiteListView.as_view()),
    path("sites/<int:pk>/", views.SiteDetailView.as_view()),
    path("sites/<int:pk>/status/", views.SiteStatusView.as_view()),
    path("transfers/", views.TransferListView.as_view()),
    path("transfers/<int:pk>/<str:action>/", views.TransferActionView.as_view()),
    path("instruments/", views.InstrumentListView.as_view()),
    path("instruments/<int:pk>/", views.InstrumentDetailView.as_view()),
    path("calibration-due/", views.CalibrationDueView.as_view()),
    path("forecast/", views.ForecastView.as_view()),
    path("quote-config/", views.QuoteConfigView.as_view()),
    path("rfq/", views.RFQView.as_view()),
    path("mrp/", views.MRPView.as_view()),
    path("atp/", views.ATPView.as_view()),
    path("rfq/order/", views.RFQOrderView.as_view()),
    path("rfq/emails/", views.RFQEmailsView.as_view()),
    path("quote-config/order/", views.QuoteOrderView.as_view()),
    path("supplier-risk/requisition/", views.RequisitionView.as_view()),
    path("instruments/<int:pk>/report/", views.InstrumentReportView.as_view()),
    path("executive/", views.ExecutiveView.as_view()),
]
