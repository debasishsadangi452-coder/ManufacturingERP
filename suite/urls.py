from django.urls import path

from . import views

urlpatterns = [
    path("registers/", views.RegisterListView.as_view()),
    path("records/<str:kind>/", views.RecordListView.as_view()),
    path("records/<str:kind>/<int:pk>/status/", views.RecordStatusView.as_view()),
    path("hr-overview/", views.HROverviewView.as_view()),
    path("insights/", views.InsightsView.as_view()),
    path("support/", views.SupportView.as_view()),
]
