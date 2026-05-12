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
  Sparkles,
  Activity,
  Zap,
  Globe,
  Compass,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface Shipment {
  id: string;
  order_number: string;
  customer: string;
  destination: string;
  items: { name: string; quantity: number }[];
  status: "preparing" | "loading" | "in-transit" | "delivered" | "delayed";
  driver: string;
  vehicle_name: string;
  departure_time: string;
  estimated_arrival: string;
  progress: number;
  temperature?: number;
  priority: "normal" | "high" | "urgent";
}

const statusConfig = {
  preparing: { label: "Preparing", color: "text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700", icon: Box },
  loading: { label: "Loading", color: "text-blue-500 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-900/50", icon: Package },
  "in-transit": { label: "In Transit", color: "text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-900/50", icon: Truck },
  delivered: { label: "Delivered", color: "text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-900/50", icon: CheckCircle },
  delayed: { label: "Delayed", color: "text-rose-500 bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-900/50", icon: AlertTriangle },
};

const vehicleStatusConfig = {
  available: { label: "Available", color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  "in-use": { label: "In Use", color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  maintenance: { label: "Maintenance", color: "bg-amber-500/10 text-amber-500 border-amber-500/20" },
};

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getShipments, createShipment, updateShipmentStatus, getVehicles, dispatchVehicle, getRoutes, updateRoute, startRoute, getDrivers } from "@/lib/api";

export default function Logistics() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"shipments" | "fleet" | "routes">("shipments");
  const [selectedShipment, setSelectedShipment] = useState<any | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<any | null>(null);
  const [newShipmentForm, setNewShipmentForm] = useState({ customer: "", destination: "", priority: "normal", vehicle: "", driver: "", route: "", departure_time: "" });

  // Queries
  const { data: shipments = [] } = useQuery({
    queryKey: ['shipments'],
    queryFn: async () => (await getShipments()).data
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => (await getVehicles()).data
  });

  const { data: routes = [] } = useQuery({
    queryKey: ['routes'],
    queryFn: async () => (await getRoutes()).data
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['drivers'],
    queryFn: async () => (await getDrivers()).data
  });

  const [isNewShipmentOpen, setIsNewShipmentOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const startRouteMutation = useMutation({
    mutationFn: (id: number) => startRoute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routes'] });
      toast.success("Operational Route Activated", { description: "Real-time coordinate streaming initialized." });
    }
  });

  const dispatchVehicleMutation = useMutation({
    mutationFn: (id: number) => dispatchVehicle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      toast.success("Fleet Asset Dispatched", { description: "Telemetry transmission established." });
    }
  });

  const updateRouteMutation = useMutation({
    mutationFn: ({ id, data }: { id: number, data: any }) => updateRoute(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routes'] });
      toast.success("Route Parameters Updated");
      setSelectedRoute(null);
    }
  });

  const createShipmentMutation = useMutation({
    mutationFn: (data: any) => createShipment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      toast.success("Shipment Created", { description: "The shipment has been initialized." });
      setIsNewShipmentOpen(false);
      setNewShipmentForm({ customer: "", destination: "", priority: "normal", vehicle: "", driver: "", route: "", departure_time: "" });
    },
    onError: (err: any) => {
      const errData = err.response?.data;
      const msg = errData
        ? (typeof errData === 'string' ? errData : Object.entries(errData).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' | '))
        : "Check required fields.";
      toast.error("Failed to create shipment", { description: msg });
    }
  });

  const stats = {
    totalShipments: shipments.length,
    inTransit: shipments.filter((s: any) => s.status === "in-transit").length,
    delivered: shipments.filter((s: any) => s.status === "delivered").length,
    delayed: shipments.filter((s: any) => s.status === "delayed").length,
  };

  const filteredShipments = shipments.filter((shipment: any) => {
    const matchesSearch = (shipment.order_number?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                         (shipment.customer?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === "all" || shipment.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <MainLayout title="Logistics" subtitle="Fleet coordination and supply chain management">
      <div className="space-y-8 pb-20">
        
        {/* Fleet Stats */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Active Shipments", value: stats.totalShipments, icon: Package, trend: "Stable", trendColor: "text-blue-500" },
            { label: "Global Transit", value: stats.inTransit, icon: Globe, trend: "High Flow", trendColor: "text-indigo-500" },
            { label: "Successful Cycles", value: stats.delivered, icon: CheckCircle, trend: "99.2%", trendUp: true },
            { label: "Operational Latency", value: stats.delayed, icon: AlertTriangle, trend: "Critical", trendColor: "text-rose-500" },
          ].map((stat, index) => (
            <motion.div 
              key={stat.label} 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ delay: index * 0.1 }}
            >
              <Card variant="glass" className="relative group overflow-hidden hover:border-blue-500/50 transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground text-slate-400">{stat.label}</p>
                      <h3 className="kpi-value text-slate-900 dark:text-white">{stat.value}</h3>
                      <p className={cn("text-[10px] font-bold uppercase", stat.trendColor || (stat.trendUp ? "text-emerald-500" : "text-rose-500"))}>
                        {stat.trend} <span className="text-slate-400">indicator</span>
                      </p>
                    </div>
                    <div className="h-12 w-12 rounded-2xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:rotate-12 transition-transform duration-500">
                      <stat.icon className="h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Operational Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-white dark:bg-slate-900/50 p-6 rounded-2xl border border-blue-50 dark:border-blue-900/20 backdrop-blur-sm shadow-sm">
           <div className="flex flex-wrap items-center gap-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
              {[
                { id: "shipments", label: "Shipments", icon: Package },
                { id: "fleet", label: "Fleet Telemetry", icon: Truck },
                { id: "routes", label: "Operational Routes", icon: Route },
              ].map((tab) => (
                <Button 
                  key={tab.id} 
                  variant={activeTab === tab.id ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    "rounded-lg px-4 h-9 text-[11px] font-semibold uppercase tracking-wider transition-all",
                    activeTab === tab.id ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-500 hover:text-blue-500"
                  )}
                >
                  <tab.icon className="h-3.5 w-3.5 mr-2" />
                  {tab.label}
                </Button>
              ))}
           </div>

           <div className="flex items-center gap-3">
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <Input 
                  placeholder="Order / Customer ID..." 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 w-48 text-[10px] font-bold bg-slate-100 dark:bg-slate-950 border-none rounded-lg" 
                />
             </div>
             <Button variant="outline" className="h-9 px-4 rounded-lg border-blue-100 dark:border-blue-900/50 text-blue-600 dark:text-blue-400 font-semibold text-[10px] uppercase tracking-widest">
                <Filter className="mr-2 h-3.5 w-3.5" /> Filter
             </Button>
             <Button 
              className="h-9 px-6 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px] uppercase tracking-widest shadow-lg shadow-blue-600/30"
              onClick={() => setIsNewShipmentOpen(true)}
             >
                <Plus className="mr-2 h-4 w-4" /> Initialize Shipment
             </Button>
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {activeTab === "shipments" && (
            <motion.div 
              key="shipments" 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            >
              {filteredShipments.map((shipment: any, idx: number) => {
                const config = statusConfig[shipment.status];
                const StatusIcon = config.icon;
                return (
                  <Card key={shipment.id} variant="glass" className="group overflow-hidden hover:border-blue-500/30 transition-all duration-300 relative">
                    <CardHeader className="p-6 bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                           <p className="text-[10px] font-semibold text-blue-600 uppercase tracking-widest">{shipment.id}</p>
                           <CardTitle className="text-base font-semibold tracking-tight text-foreground uppercase truncate max-w-[180px]">{shipment.order_number}</CardTitle>
                        </div>
                        <Badge variant="glass" className={cn("h-5 px-2 text-[9px] font-semibold uppercase border", config.color)}>
                          <StatusIcon className="mr-1 h-3 w-3" />
                          {config.label}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                       <div className="space-y-4">
                          <div className="flex items-center gap-3">
                             <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                                <User className="h-4 w-4" />
                             </div>
                             <div className="space-y-0.5">
                                <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Consignee</p>
                                <p className="text-xs font-semibold text-slate-900 dark:text-white uppercase">{shipment.customer}</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-3">
                             <div className="h-8 w-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                                <MapPin className="h-4 w-4" />
                             </div>
                             <div className="space-y-0.5">
                                <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest">Operational Destination</p>
                                <p className="text-xs font-bold text-slate-600 dark:text-slate-400 truncate max-w-[200px]">{shipment.destination}</p>
                             </div>
                          </div>
                       </div>

                       <div className="space-y-2">
                          <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                             <span className="text-slate-400">Transit Progress</span>
                             <span className="text-blue-600">{shipment.progress}%</span>
                          </div>
                          <Progress value={shipment.progress} className={cn("h-1.5", shipment.status === "delayed" ? "[&>div]:bg-rose-500" : "[&>div]:bg-blue-600")} />
                       </div>

                       <div className="flex justify-between items-center pt-4 border-t border-blue-50 dark:border-blue-900/10">
                          <div className="flex flex-col gap-1">
                             <div className="flex items-center gap-2">
                                <Truck className="h-3.5 w-3.5 text-slate-400" />
                                <span className="text-[10px] font-semibold uppercase text-slate-500 tracking-widest">{shipment.vehicle_name || "No vehicle"}</span>
                             </div>
                             {shipment.route_name && (
                               <div className="flex items-center gap-2">
                                  <Route className="h-3.5 w-3.5 text-slate-400" />
                                  <span className="text-[10px] font-semibold uppercase text-slate-500 tracking-widest">{shipment.route_name}</span>
                               </div>
                             )}
                          </div>
                          <div className="flex items-center gap-2">
                             <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600" onClick={() => setSelectedShipment(shipment)}>
                                <Eye className="h-4 w-4" />
                             </Button>
                             <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600">
                                <Navigation className="h-4 w-4" />
                             </Button>
                          </div>
                       </div>
                    </CardContent>
                  </Card>
                );
              })}
            </motion.div>
          )}

          {activeTab === "fleet" && (
            <motion.div key="fleet" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {vehicles.map((vehicle: any, idx: number) => {
                 const config = vehicleStatusConfig[vehicle.status];
                 return (
                   <Card key={vehicle.id} variant="glass" className="p-6 group hover:border-blue-500/30 transition-all duration-300 relative overflow-hidden">
                      <div className="flex justify-between items-start mb-8">
                         <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-2xl bg-blue-600/10 flex items-center justify-center text-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                               <Truck className="h-6 w-6" />
                            </div>
                            <div className="space-y-0.5">
                               <h4 className="text-base font-semibold uppercase tracking-tight text-foreground">{vehicle.id}</h4>
                               <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{vehicle.name}</p>
                            </div>
                         </div>
                         <Badge variant="glass" className={cn("h-5 px-2 text-[9px] font-semibold uppercase border", config.color)}>
                            {config.label}
                         </Badge>
                      </div>

                      <div className="space-y-6">
                         <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                               <p className="text-[9px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-widest flex items-center gap-1.5">
                                  <Fuel className="h-3 w-3" /> Energy Matrix
                               </p>
                               <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                                     <div className={cn("h-full rounded-full", vehicle.fuel_level < 30 ? "bg-rose-500" : "bg-blue-600")} style={{ width: `${vehicle.fuel_level ?? 0}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold">{vehicle.fuel_level ?? 0}%</span>
                               </div>
                            </div>
                            <div className="space-y-1">
                               <p className="text-[9px] font-semibold uppercase text-slate-500 dark:text-slate-400 tracking-widest flex items-center gap-1.5">
                                  <Activity className="h-3 w-3" /> Load Factor
                               </p>
                               <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                                     <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${vehicle.capacity > 0 ? Math.round((vehicle.current_load / vehicle.capacity) * 100) : 0}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold">{vehicle.capacity > 0 ? Math.round((vehicle.current_load / vehicle.capacity) * 100) : 0}%</span>
                               </div>
                            </div>
                         </div>

                         <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10 space-y-3">
                            <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                               <span className="text-slate-500 dark:text-slate-400">Current Deployment</span>
                               <span className="text-blue-600">{vehicle.driver || "Unassigned"}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                               <span className="text-slate-500 dark:text-slate-400">Operational Location</span>
                               <span className="text-foreground">{vehicle.current_location || "Sector Alpha"}</span>
                            </div>
                         </div>
                      </div>

                      <div className="mt-6 pt-6 border-t border-blue-50 dark:border-blue-900/10 flex gap-2">
                         <Button 
                          variant="ghost" 
                          className="flex-1 h-9 rounded-xl text-xs font-semibold text-blue-600 hover:bg-blue-600/10 transition-colors"
                          disabled={vehicle.status !== 'available'}
                          onClick={() => dispatchVehicleMutation.mutate(vehicle.id)}
                         >
                          {vehicle.status === 'available' ? 'Dispatch Asset' : 'Asset Deployed'}
                         </Button>
                         <Button variant="ghost" className="flex-1 h-9 rounded-xl text-xs text-muted-foreground text-slate-600 dark:text-slate-300 hover:text-foreground dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors">Telemetry</Button>
                      </div>
                   </Card>
                 );
              })}
            </motion.div>
          )}

          {activeTab === "routes" && (
            <motion.div key="routes" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
               <Card variant="glass" className="overflow-hidden border-none shadow-none">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 dark:bg-slate-900/50 border-b border-blue-50 dark:border-blue-900/10">
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Operational Route</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Coordinates</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Distance</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Deployment</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400">Efficiency</th>
                          <th className="px-6 py-4 text-xs font-medium text-muted-foreground text-slate-400 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-50 dark:divide-blue-900/10">
                        {routes.map((route: any) => (
                          <tr key={route.id} className="hover:bg-blue-50/20 dark:hover:bg-blue-900/10 transition-colors group">
                            <td className="px-6 py-5">
                               <div className="flex items-center gap-3">
                                  <div className="h-8 w-8 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600">
                                     <Compass className="h-4 w-4" />
                                  </div>
                                  <div className="space-y-0.5">
                                     <p className="text-sm font-semibold text-foreground uppercase tracking-tight">{route.name}</p>
                                     <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{route.id}</p>
                                  </div>
                               </div>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">{route.stops} Coordinates</span>
                            </td>
                            <td className="px-6 py-5">
                               <span className="text-xs font-bold text-slate-400 uppercase">{route.distance}</span>
                            </td>
                            <td className="px-6 py-5">
                               <Badge variant="glass" className="h-5 px-2 text-[9px] font-semibold uppercase">{route.vehicle_name || "Unassigned"}</Badge>
                            </td>
                            <td className="px-6 py-5">
                               <div className="flex items-center gap-3">
                                  <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                                     <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${route.efficiency}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold">{route.efficiency}%</span>
                               </div>
                            </td>
                            <td className="px-6 py-5 text-right">
                               <div className="flex justify-end gap-2">
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className={cn(
                                      "h-9 w-9 rounded-xl transition-all duration-300",
                                      route.status === 'planned' ? "text-blue-500 hover:bg-blue-600 hover:text-white shadow-sm" : "text-slate-300 cursor-not-allowed"
                                    )}
                                    disabled={route.status !== 'planned'}
                                    onClick={() => startRouteMutation.mutate(route.id)}
                                  >
                                     <Navigation className="h-4.5 w-4.5" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-9 w-9 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 transition-all"
                                    onClick={() => setSelectedRoute(route)}
                                  >
                                     <Edit2 className="h-4.5 w-4.5" />
                                  </Button>
                               </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
               </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Shipment Detail Modal */}
      <Dialog open={!!selectedShipment} onOpenChange={(open) => !open && setSelectedShipment(null)}>
        <DialogContent className="sm:max-w-[500px] bg-white dark:bg-card border border-border shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">Shipment Details</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">Tracking and cargo information</DialogDescription>
          </DialogHeader>
          {selectedShipment && (
            <div className="grid gap-5 py-4">
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-600/10 border border-blue-200 dark:border-blue-500/20">
                     <p className="text-xs font-medium text-muted-foreground mb-1">Order ID</p>
                     <p className="text-sm font-semibold text-foreground">{selectedShipment.order_number}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-600/10 border border-blue-200 dark:border-blue-500/20">
                     <p className="text-xs font-medium text-muted-foreground mb-1">Status</p>
                     <Badge variant="glass" className="font-semibold text-xs">{selectedShipment.status}</Badge>
                  </div>
               </div>

               <div className="space-y-3">
                  <div className="flex items-center gap-3">
                     <MapPin className="h-4 w-4 text-primary" />
                     <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">Destination</p>
                        <p className="text-sm font-semibold text-foreground">{selectedShipment.destination}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-3">
                     <User className="h-4 w-4 text-primary" />
                     <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">Driver</p>
                        <p className="text-sm font-semibold text-foreground">{selectedShipment.driver_name || "Unassigned"}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-3">
                     <Truck className="h-4 w-4 text-primary" />
                     <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">Vehicle</p>
                        <p className="text-sm font-semibold text-foreground">{selectedShipment.vehicle_name || "Unassigned"}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-3">
                     <Route className="h-4 w-4 text-primary" />
                     <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">Route</p>
                        <p className="text-sm font-semibold text-foreground">{selectedShipment.route_name || "No route assigned"}</p>
                     </div>
                  </div>
                  {selectedShipment.notes && (
                  <div className="flex items-start gap-3">
                     <Package className="h-4 w-4 text-primary mt-0.5" />
                     <div className="space-y-0.5">
                        <p className="text-xs font-medium text-muted-foreground">Notes</p>
                        <p className="text-sm text-foreground">{selectedShipment.notes}</p>
                     </div>
                  </div>
                  )}
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium text-muted-foreground">
                     <span>Transit Progress</span>
                     <span className="text-primary">{selectedShipment.progress}%</span>
                  </div>
                  <Progress value={selectedShipment.progress} className="h-2 [&>div]:bg-primary" />
               </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSelectedShipment(null)} className="h-10 rounded-lg">Close</Button>
            <Button
              className="h-10 flex-1 rounded-lg bg-primary hover:bg-primary/90 text-white"
              onClick={() => { toast.info("Live tracking coming soon") }}
            >
              Track Shipment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Route Modal */}
      <Dialog open={!!selectedRoute} onOpenChange={(open) => !open && setSelectedRoute(null)}>
        <DialogContent className="bg-white dark:bg-slate-900 border-blue-100 dark:border-blue-900/20">
          <DialogHeader>
            <DialogTitle className="text-foreground">Edit Operational Route</DialogTitle>
            <DialogDescription>Adjust coordinates and deployment parameters</DialogDescription>
          </DialogHeader>
          {selectedRoute && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-slate-500 dark:text-slate-400">Route Name</Label>
                <Input defaultValue={selectedRoute.name} id="edit-route-name" className="bg-slate-50 dark:bg-slate-950" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-500 dark:text-slate-400">Coordinates</Label>
                  <Input defaultValue={selectedRoute.stops} type="number" id="edit-route-stops" className="bg-slate-50 dark:bg-slate-950" />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-500 dark:text-slate-400">Efficiency Goal</Label>
                  <Input defaultValue={selectedRoute.efficiency} type="number" id="edit-route-efficiency" className="bg-slate-50 dark:bg-slate-950" />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setSelectedRoute(null)}>Cancel</Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                const name = (document.getElementById('edit-route-name') as HTMLInputElement).value;
                const stops = parseInt((document.getElementById('edit-route-stops') as HTMLInputElement).value);
                const efficiency = parseInt((document.getElementById('edit-route-efficiency') as HTMLInputElement).value);
                updateRouteMutation.mutate({ id: selectedRoute.id, data: { name, stops, efficiency } });
              }}
            >
              Update Parameters
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Shipment Modal */}
      <AnimatePresence>
        {isNewShipmentOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl border border-border shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">New Shipment</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Create a new outbound shipment</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setIsNewShipmentOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Customer / Consignee</Label>
                    <Input placeholder="e.g. Rajesh Beverages Pvt Ltd" value={newShipmentForm.customer} onChange={e => setNewShipmentForm(f => ({ ...f, customer: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Destination</Label>
                    <Input placeholder="City, State" value={newShipmentForm.destination} onChange={e => setNewShipmentForm(f => ({ ...f, destination: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Priority</Label>
                    <Select value={newShipmentForm.priority} onValueChange={v => setNewShipmentForm(f => ({ ...f, priority: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Vehicle</Label>
                    <Select value={newShipmentForm.vehicle} onValueChange={v => setNewShipmentForm(f => ({ ...f, vehicle: v }))}>
                      <SelectTrigger><SelectValue placeholder="Assign vehicle" /></SelectTrigger>
                      <SelectContent>
                        {vehicles.map((v: any) => (
                          <SelectItem key={v.id} value={v.id.toString()}>{v.name} — {v.vehicle_type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Driver</Label>
                    <Select value={newShipmentForm.driver} onValueChange={v => setNewShipmentForm(f => ({ ...f, driver: v }))}>
                      <SelectTrigger><SelectValue placeholder="Assign driver" /></SelectTrigger>
                      <SelectContent>
                        {drivers.map((d: any) => (
                          <SelectItem key={d.id} value={d.id.toString()}>{d.name} ({d.license_number})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Delivery Route</Label>
                    <Select value={newShipmentForm.route} onValueChange={v => setNewShipmentForm(f => ({ ...f, route: v }))}>
                      <SelectTrigger><SelectValue placeholder="Assign route" /></SelectTrigger>
                      <SelectContent>
                        {routes.map((r: any) => (
                          <SelectItem key={r.id} value={r.id.toString()}>{r.name} ({r.distance})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-500 dark:text-slate-300 uppercase tracking-wider">Expected Departure</Label>
                    <Input type="datetime-local" value={newShipmentForm.departure_time} onChange={e => setNewShipmentForm(f => ({ ...f, departure_time: e.target.value }))} />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="ghost" className="flex-1 h-12 rounded-xl font-semibold uppercase text-xs text-slate-600 dark:text-slate-300 hover:text-foreground dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5 transition-colors" onClick={() => setIsNewShipmentOpen(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  disabled={!newShipmentForm.customer || !newShipmentForm.destination || createShipmentMutation.isPending}
                  onClick={() => {
                    createShipmentMutation.mutate({
                      customer: newShipmentForm.customer,
                      destination: newShipmentForm.destination,
                      priority: newShipmentForm.priority,
                      notes: "",
                      vehicle: newShipmentForm.vehicle ? parseInt(newShipmentForm.vehicle) : null,
                      driver: newShipmentForm.driver ? parseInt(newShipmentForm.driver) : null,
                      route: newShipmentForm.route ? parseInt(newShipmentForm.route) : null,
                      departure_time: newShipmentForm.departure_time || null,
                      estimated_arrival: null,
                    });
                  }}
                >
                  {createShipmentMutation.isPending ? "Creating..." : "Create Shipment"}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
