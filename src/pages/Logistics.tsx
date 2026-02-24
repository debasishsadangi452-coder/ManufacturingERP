import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  Package,
  MapPin,
  Clock,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Navigation,
  Fuel,
  ThermometerSnowflake,
  Box,
  PackageCheck,
  Route,
  Calendar,
  User,
  Phone,
  MoreHorizontal,
  ChevronRight,
  X,
  Edit2,
  Printer,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface Shipment {
  id: string;
  orderNumber: string;
  customer: string;
  destination: string;
  items: { name: string; quantity: number }[];
  status: "preparing" | "loading" | "in-transit" | "delivered" | "delayed";
  driver: string;
  vehicle: string;
  departureTime: string;
  estimatedArrival: string;
  progress: number;
  temperature?: number;
  priority: "normal" | "high" | "urgent";
}

interface Vehicle {
  id: string;
  name: string;
  type: string;
  status: "available" | "in-use" | "maintenance";
  driver?: string;
  currentLocation?: string;
  fuelLevel: number;
  nextMaintenance: string;
  capacity: number;
  currentLoad: number;
}

interface DeliveryRoute {
  id: string;
  name: string;
  stops: number;
  distance: string;
  estimatedTime: string;
  assignedVehicle?: string;
  status: "planned" | "active" | "completed";
  efficiency: number;
}

const shipmentsData: Shipment[] = [
  {
    id: "SHP-001",
    orderNumber: "ORD-2024-1547",
    customer: "Metro Supermarkets",
    destination: "456 Retail Ave, Downtown",
    items: [
      { name: "Premium Cola 500ml", quantity: 5000 },
      { name: "Orange Juice 1L", quantity: 2000 },
    ],
    status: "in-transit",
    driver: "Mike Johnson",
    vehicle: "TRK-A01",
    departureTime: "08:30 AM",
    estimatedArrival: "11:45 AM",
    progress: 68,
    temperature: 4,
    priority: "high",
  },
  {
    id: "SHP-002",
    orderNumber: "ORD-2024-1548",
    customer: "FreshMart Chain",
    destination: "789 Commerce Blvd, Industrial District",
    items: [
      { name: "Sparkling Water 500ml", quantity: 8000 },
      { name: "Energy Drink 250ml", quantity: 3000 },
    ],
    status: "loading",
    driver: "Sarah Williams",
    vehicle: "TRK-B02",
    departureTime: "10:00 AM",
    estimatedArrival: "02:30 PM",
    progress: 25,
    priority: "normal",
  },
  {
    id: "SHP-003",
    orderNumber: "ORD-2024-1545",
    customer: "City Hospital",
    destination: "123 Health St, Medical Center",
    items: [
      { name: "Mineral Water 500ml", quantity: 2000 },
    ],
    status: "delivered",
    driver: "Tom Davis",
    vehicle: "TRK-C03",
    departureTime: "06:00 AM",
    estimatedArrival: "08:30 AM",
    progress: 100,
    temperature: 5,
    priority: "urgent",
  },
  {
    id: "SHP-004",
    orderNumber: "ORD-2024-1549",
    customer: "Quick Stop Convenience",
    destination: "321 Main Street, Suburb",
    items: [
      { name: "Premium Cola 330ml", quantity: 1000 },
      { name: "Lemon Soda 500ml", quantity: 500 },
    ],
    status: "delayed",
    driver: "John Smith",
    vehicle: "TRK-D04",
    departureTime: "07:00 AM",
    estimatedArrival: "10:00 AM",
    progress: 45,
    priority: "normal",
  },
  {
    id: "SHP-005",
    orderNumber: "ORD-2024-1550",
    customer: "Grand Hotel",
    destination: "555 Luxury Lane, City Center",
    items: [
      { name: "Premium Cola 500ml", quantity: 3000 },
      { name: "Sparkling Water 750ml", quantity: 2000 },
      { name: "Orange Juice 1L", quantity: 1500 },
    ],
    status: "preparing",
    driver: "Unassigned",
    vehicle: "TRK-E05",
    departureTime: "12:00 PM",
    estimatedArrival: "03:00 PM",
    progress: 0,
    priority: "high",
  },
];

const vehiclesData: Vehicle[] = [
  { id: "TRK-A01", name: "Freightliner M2", type: "Refrigerated", status: "in-use", driver: "Mike Johnson", currentLocation: "En route - Highway 101", fuelLevel: 72, nextMaintenance: "Dec 15, 2024", capacity: 15000, currentLoad: 12000 },
  { id: "TRK-B02", name: "Isuzu NPR-HD", type: "Refrigerated", status: "in-use", driver: "Sarah Williams", currentLocation: "Warehouse B - Loading Dock", fuelLevel: 85, nextMaintenance: "Dec 20, 2024", capacity: 10000, currentLoad: 8500 },
  { id: "TRK-C03", name: "Hino 268", type: "Standard", status: "available", fuelLevel: 90, nextMaintenance: "Jan 5, 2025", capacity: 12000, currentLoad: 0 },
  { id: "TRK-D04", name: "Kenworth T270", type: "Refrigerated", status: "in-use", driver: "John Smith", currentLocation: "Traffic delay - Route 45", fuelLevel: 45, nextMaintenance: "Dec 10, 2024", capacity: 18000, currentLoad: 5000 },
  { id: "TRK-E05", name: "Peterbilt 220", type: "Standard", status: "available", fuelLevel: 95, nextMaintenance: "Jan 15, 2025", capacity: 14000, currentLoad: 0 },
  { id: "TRK-F06", name: "Volvo VNR", type: "Refrigerated", status: "maintenance", fuelLevel: 30, nextMaintenance: "In Progress", capacity: 20000, currentLoad: 0 },
];

const routesData: DeliveryRoute[] = [
  { id: "RT-001", name: "Downtown Circuit", stops: 8, distance: "45 km", estimatedTime: "3h 30m", assignedVehicle: "TRK-A01", status: "active", efficiency: 92 },
  { id: "RT-002", name: "Industrial Zone", stops: 5, distance: "62 km", estimatedTime: "4h 15m", assignedVehicle: "TRK-B02", status: "active", efficiency: 87 },
  { id: "RT-003", name: "Suburban Route A", stops: 12, distance: "78 km", estimatedTime: "5h 00m", status: "planned", efficiency: 0 },
  { id: "RT-004", name: "Hospital Circuit", stops: 3, distance: "28 km", estimatedTime: "2h 00m", status: "completed", efficiency: 95 },
  { id: "RT-005", name: "Shopping District", stops: 6, distance: "35 km", estimatedTime: "2h 45m", status: "planned", efficiency: 0 },
];

const statusConfig = {
  preparing: { label: "Preparing", color: "bg-muted text-muted-foreground", icon: Box },
  loading: { label: "Loading", color: "bg-info/20 text-info border-info/30", icon: Package },
  "in-transit": { label: "In Transit", color: "bg-primary/20 text-primary border-primary/30", icon: Truck },
  delivered: { label: "Delivered", color: "bg-success/20 text-success border-success/30", icon: CheckCircle },
  delayed: { label: "Delayed", color: "bg-destructive/20 text-destructive border-destructive/30", icon: AlertTriangle },
};

const vehicleStatusConfig = {
  available: { label: "Available", color: "bg-success/20 text-success" },
  "in-use": { label: "In Use", color: "bg-primary/20 text-primary" },
  maintenance: { label: "Maintenance", color: "bg-warning/20 text-warning" },
};

export default function Logistics() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"shipments" | "fleet" | "routes">("shipments");
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [shipments, setShipments] = useState(shipmentsData);
  const [vehicles, setVehicles] = useState(vehiclesData);
  const [routes, setRoutes] = useState(routesData);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showNewShipmentModal, setShowNewShipmentModal] = useState(false);
  const [showNewVehicleModal, setShowNewVehicleModal] = useState(false);
  const [showNewRouteModal, setShowNewRouteModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const stats = {
    totalShipments: shipments.length,
    inTransit: shipments.filter((s) => s.status === "in-transit").length,
    delivered: shipments.filter((s) => s.status === "delivered").length,
    delayed: shipments.filter((s) => s.status === "delayed").length,
  };

  const handleTrackShipment = (shipment: Shipment) => {
    setSelectedShipment(shipment);
    toast.info("Tracking " + shipment.id, {
      description: `Current progress: ${shipment.progress}%`,
    });
  };

  const handleStartRoute = (routeId: string) => {
    setRoutes(routes.map(r => r.id === routeId ? { ...r, status: "active" as const, efficiency: 85 } : r));
    toast.success("Route Started", { description: `Route ${routeId} is now active` });
  };

  const handleDispatchVehicle = (vehicleId: string) => {
    setVehicles(vehicles.map(v => v.id === vehicleId ? { ...v, status: "in-use" as const } : v));
    toast.success("Vehicle Dispatched", { description: `${vehicleId} has been dispatched` });
  };

  const handleUpdateStatus = (shipmentId: string, newStatus: Shipment["status"]) => {
    setShipments(shipments.map(s => 
      s.id === shipmentId ? { ...s, status: newStatus, progress: newStatus === "delivered" ? 100 : s.progress } : s
    ));
    toast.success("Status Updated", { description: `Shipment ${shipmentId} marked as ${newStatus}` });
  };

  const handleExport = () => {
    const csvContent = [
      ["Shipment ID", "Customer", "Status", "Driver", "Vehicle", "Progress"],
      ...shipments.map(s => [s.id, s.customer, s.status, s.driver, s.vehicle, s.progress])
    ].map(row => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shipments.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export Complete", { description: "Shipments exported to CSV" });
  };

  const handleCallDriver = (phone: string) => {
    toast.info("Calling Driver", { description: `Dialing driver...` });
  };

  const handlePrint = () => {
    toast.success("Print Job Sent", { description: "Shipment details sent to printer" });
  };

  const filteredShipments = shipments.filter((shipment) => {
    const matchesSearch = shipment.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         shipment.customer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || shipment.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <MainLayout title="Logistics & Delivery" subtitle="Manage shipments, fleet, and delivery routes">
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Shipments", value: stats.totalShipments, icon: Package, color: "text-muted-foreground bg-muted/50" },
            { label: "In Transit", value: stats.inTransit, icon: Truck, color: "text-primary bg-primary/10" },
            { label: "Delivered Today", value: stats.delivered, icon: CheckCircle, color: "text-success bg-success/10" },
            { label: "Delayed", value: stats.delayed, icon: AlertTriangle, color: "text-destructive bg-destructive/10" },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={cn("rounded-xl p-3", stat.color)}>
                    <stat.icon className="h-5 w-5" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-2">
          {[
            { id: "shipments", label: "Shipments", icon: Package },
            { id: "fleet", label: "Fleet Management", icon: Truck },
            { id: "routes", label: "Delivery Routes", icon: Route },
          ].map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className="gap-2"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </Button>
          ))}
        </div>

        {/* Shipments Tab */}
        <AnimatePresence mode="wait">
          {activeTab === "shipments" && (
            <motion.div
              key="shipments"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Search and Filters */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="relative w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search orders or customers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-card/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="sm" onClick={() => setShowFilterModal(true)}>
                    <Filter className="mr-2 h-4 w-4" />
                    Filter
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleExport}>
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                  <Button variant="premium" size="sm" onClick={() => setShowNewShipmentModal(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    New Shipment
                  </Button>
                </div>
              </div>

              {/* Shipments Grid */}
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredShipments.map((shipment, index) => {
                  const StatusIcon = statusConfig[shipment.status].icon;
                  return (
                    <motion.div
                      key={shipment.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card variant="glass" className="p-4 hover:border-primary/30 transition-all cursor-pointer">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-foreground">{shipment.id}</span>
                              {shipment.priority === "urgent" && (
                                <Badge variant="destructive" className="text-xs">Urgent</Badge>
                              )}
                              {shipment.priority === "high" && (
                                <Badge variant="warning" className="text-xs">High Priority</Badge>
                              )}
                            </div>
                            <span className="text-sm text-muted-foreground">{shipment.orderNumber}</span>
                          </div>
                          <Badge className={statusConfig[shipment.status].color}>
                            <StatusIcon className="mr-1 h-3 w-3" />
                            {statusConfig[shipment.status].label}
                          </Badge>
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="flex items-center gap-2 text-sm">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-foreground">{shipment.customer}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground truncate">{shipment.destination}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span className="text-muted-foreground">{shipment.departureTime}</span>
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                            <span className="text-foreground">{shipment.estimatedArrival}</span>
                          </div>
                        </div>

                        {/* Progress */}
                        <div className="mb-4">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground">Delivery Progress</span>
                            <span className="text-foreground font-medium">{shipment.progress}%</span>
                          </div>
                          <Progress 
                            value={shipment.progress} 
                            className={cn(
                              "h-2",
                              shipment.status === "delayed" && "[&>div]:bg-destructive",
                              shipment.status === "delivered" && "[&>div]:bg-success"
                            )}
                          />
                        </div>

                        {/* Items */}
                        <div className="text-xs text-muted-foreground mb-4">
                          {shipment.items.map((item, i) => (
                            <span key={i}>
                              {item.name} ({item.quantity.toLocaleString()})
                              {i < shipment.items.length - 1 && ", "}
                            </span>
                          ))}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-between pt-3 border-t border-border">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Truck className="h-4 w-4" />
                            <span>{shipment.vehicle}</span>
                            <span className="text-border">|</span>
                            <span>{shipment.driver}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="ghost" 
                              size="icon-sm"
                              onClick={() => handleTrackShipment(shipment)}
                            >
                              <Navigation className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon-sm"
                              onClick={() => handleUpdateStatus(shipment.id, shipment.status === "in-transit" ? "delivered" : "in-transit")}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon-sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Temperature indicator for refrigerated */}
                        {shipment.temperature !== undefined && (
                          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                            <ThermometerSnowflake className="h-4 w-4 text-info" />
                            <span className="text-sm text-info">{shipment.temperature}°C</span>
                            <Badge variant="info" className="text-xs ml-auto">Refrigerated</Badge>
                          </div>
                        )}
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Fleet Tab */}
          {activeTab === "fleet" && (
            <motion.div
              key="fleet"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Vehicle Fleet</h3>
                <Button variant="premium" size="sm" onClick={() => setShowNewVehicleModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Vehicle
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                {vehicles.map((vehicle, index) => (
                  <motion.div
                    key={vehicle.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card variant="glass" className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Truck className="h-5 w-5 text-primary" />
                            <span className="font-semibold text-foreground">{vehicle.id}</span>
                          </div>
                          <span className="text-sm text-muted-foreground">{vehicle.name}</span>
                        </div>
                        <Badge className={vehicleStatusConfig[vehicle.status].color}>
                          {vehicleStatusConfig[vehicle.status].label}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Type</span>
                          <span className="text-foreground">{vehicle.type}</span>
                        </div>

                        {vehicle.driver && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Driver</span>
                            <span className="text-foreground">{vehicle.driver}</span>
                          </div>
                        )}

                        {vehicle.currentLocation && (
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground truncate">{vehicle.currentLocation}</span>
                          </div>
                        )}

                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Fuel className="h-3 w-3" /> Fuel Level
                            </span>
                            <span className="text-foreground">{vehicle.fuelLevel}%</span>
                          </div>
                          <Progress 
                            value={vehicle.fuelLevel} 
                            className={cn(
                              "h-2",
                              vehicle.fuelLevel < 30 && "[&>div]:bg-destructive",
                              vehicle.fuelLevel >= 30 && vehicle.fuelLevel < 50 && "[&>div]:bg-warning"
                            )}
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-muted-foreground">Load Capacity</span>
                            <span className="text-foreground">
                              {vehicle.currentLoad.toLocaleString()} / {vehicle.capacity.toLocaleString()} units
                            </span>
                          </div>
                          <Progress value={(vehicle.currentLoad / vehicle.capacity) * 100} className="h-2" />
                        </div>

                        <div className="flex items-center justify-between text-sm pt-2">
                          <span className="text-muted-foreground">Next Maintenance</span>
                          <span className={cn(
                            "text-foreground",
                            vehicle.nextMaintenance === "In Progress" && "text-warning"
                          )}>{vehicle.nextMaintenance}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
                        {vehicle.status === "available" && (
                          <Button 
                            variant="default" 
                            size="sm" 
                            className="flex-1"
                            onClick={() => handleDispatchVehicle(vehicle.id)}
                          >
                            <Play className="mr-2 h-4 w-4" />
                            Dispatch
                          </Button>
                        )}
                        {vehicle.status === "in-use" && (
                          <Button variant="outline" size="sm" className="flex-1">
                            <Navigation className="mr-2 h-4 w-4" />
                            Track
                          </Button>
                        )}
                        {vehicle.status === "maintenance" && (
                          <Button variant="warning" size="sm" className="flex-1">
                            <RotateCcw className="mr-2 h-4 w-4" />
                            View Status
                          </Button>
                        )}
                        <Button variant="ghost" size="icon-sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Routes Tab */}
          {activeTab === "routes" && (
            <motion.div
              key="routes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">Delivery Routes</h3>
                <Button variant="premium" size="sm" onClick={() => setShowNewRouteModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Plan Route
                </Button>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Route</th>
                          <th>Stops</th>
                          <th>Distance</th>
                          <th>Est. Time</th>
                          <th>Vehicle</th>
                          <th>Status</th>
                          <th>Efficiency</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {routesData.map((route, index) => (
                          <motion.tr
                            key={route.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                          >
                            <td>
                              <div className="flex items-center gap-2">
                                <Route className="h-4 w-4 text-primary" />
                                <div>
                                  <span className="font-medium text-foreground">{route.name}</span>
                                  <span className="block text-xs text-muted-foreground">{route.id}</span>
                                </div>
                              </div>
                            </td>
                            <td className="text-foreground">{route.stops}</td>
                            <td className="text-muted-foreground">{route.distance}</td>
                            <td className="text-muted-foreground">{route.estimatedTime}</td>
                            <td>
                              {route.assignedVehicle ? (
                                <Badge variant="glass">{route.assignedVehicle}</Badge>
                              ) : (
                                <span className="text-muted-foreground">Unassigned</span>
                              )}
                            </td>
                            <td>
                              <Badge
                                variant={
                                  route.status === "active" ? "success" :
                                  route.status === "completed" ? "info" : "glass"
                                }
                              >
                                {route.status.charAt(0).toUpperCase() + route.status.slice(1)}
                              </Badge>
                            </td>
                            <td>
                              {route.efficiency > 0 ? (
                                <div className="flex items-center gap-2">
                                  <Progress value={route.efficiency} className="h-2 w-16" />
                                  <span className="text-sm text-foreground">{route.efficiency}%</span>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                            <td className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                {route.status === "planned" && (
                                  <Button 
                                    variant="default" 
                                    size="sm"
                                    onClick={() => handleStartRoute(route.id)}
                                  >
                                    <Play className="mr-1 h-3 w-3" />
                                    Start
                                  </Button>
                                )}
                                {route.status === "active" && (
                                  <Button variant="outline" size="sm">
                                    <Eye className="mr-1 h-3 w-3" />
                                    Track
                                  </Button>
                                )}
                                <Button variant="ghost" size="icon-sm">
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Shipment Detail Modal */}
        <AnimatePresence>
          {selectedShipment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setSelectedShipment(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-lg mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-foreground">{selectedShipment.id}</h3>
                      <p className="text-sm text-muted-foreground">{selectedShipment.orderNumber}</p>
                    </div>
                    <Button variant="ghost" size="icon-sm" onClick={() => setSelectedShipment(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Customer</p>
                        <p className="text-sm text-foreground">{selectedShipment.customer}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Status</p>
                        <Badge className={statusConfig[selectedShipment.status].color}>
                          {statusConfig[selectedShipment.status].label}
                        </Badge>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Destination</p>
                      <p className="text-sm text-foreground">{selectedShipment.destination}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Driver</p>
                        <p className="text-sm text-foreground">{selectedShipment.driver}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Vehicle</p>
                        <p className="text-sm text-foreground">{selectedShipment.vehicle}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Items</p>
                      <div className="space-y-1">
                        {selectedShipment.items.map((item, i) => (
                          <div key={i} className="flex justify-between text-sm">
                            <span className="text-foreground">{item.name}</span>
                            <span className="text-muted-foreground">{item.quantity.toLocaleString()} units</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-2">
                        <span className="text-muted-foreground">Delivery Progress</span>
                        <span className="text-foreground font-medium">{selectedShipment.progress}%</span>
                      </div>
                      <Progress value={selectedShipment.progress} className="h-3" />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-6 pt-4 border-t border-border">
                    <Button variant="outline" className="flex-1" onClick={() => handleCallDriver(selectedShipment.driver)}>
                      <Phone className="mr-2 h-4 w-4" />
                      Call Driver
                    </Button>
                    <Button variant="default" className="flex-1" onClick={() => toast.success("Live Tracking", { description: "Opening GPS tracking..." })}>
                      <Navigation className="mr-2 h-4 w-4" />
                      Live Track
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handlePrint}>
                      <Printer className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filter Modal */}
        <AnimatePresence>
          {showFilterModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowFilterModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="w-full max-w-md mx-4"
                onClick={(e) => e.stopPropagation()}
              >
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">Filter Shipments</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowFilterModal(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>Status</Label>
                      <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Status</SelectItem>
                          <SelectItem value="preparing">Preparing</SelectItem>
                          <SelectItem value="loading">Loading</SelectItem>
                          <SelectItem value="in-transit">In Transit</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="delayed">Delayed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => { setFilterStatus("all"); setShowFilterModal(false); }}>Clear</Button>
                      <Button className="flex-1" onClick={() => setShowFilterModal(false)}>Apply</Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* New Shipment Modal */}
        <AnimatePresence>
          {showNewShipmentModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowNewShipmentModal(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                className="w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">New Shipment</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNewShipmentModal(false)}><X className="h-4 w-4" /></Button>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4">Create shipment from pending orders in Procurement.</p>
                  <Button className="w-full" onClick={() => { setShowNewShipmentModal(false); toast.success("Redirecting to Orders"); }}>View Pending Orders</Button>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* New Vehicle Modal */}
        <AnimatePresence>
          {showNewVehicleModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowNewVehicleModal(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                className="w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">Add Vehicle</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNewVehicleModal(false)}><X className="h-4 w-4" /></Button>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4">Vehicle registration requires fleet management approval.</p>
                  <Button className="w-full" onClick={() => { setShowNewVehicleModal(false); toast.success("Request Submitted", { description: "Fleet manager will be notified" }); }}>Submit Request</Button>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* New Route Modal */}
        <AnimatePresence>
          {showNewRouteModal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
              onClick={() => setShowNewRouteModal(false)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                className="w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
                <Card variant="glass" className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-foreground">Plan New Route</h3>
                    <Button variant="ghost" size="icon-sm" onClick={() => setShowNewRouteModal(false)}><X className="h-4 w-4" /></Button>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4">Route planning optimizes delivery based on pending shipments.</p>
                  <Button className="w-full" onClick={() => { setShowNewRouteModal(false); toast.success("Route Planned", { description: "New route added to queue" }); }}>Auto-Plan Route</Button>
                </Card>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MainLayout>
  );
}
