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
import { getShipments, updateShipmentStatus, getVehicles, dispatchVehicle, getRoutes, startRoute } from "@/lib/api";

export default function Logistics() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"shipments" | "fleet" | "routes">("shipments");
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  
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

  const [isNewShipmentOpen, setIsNewShipmentOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Mutations
  const updateShipmentMutation = useMutation({
    mutationFn: ({ id, status }: { id: number, status: string }) => updateShipmentStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      toast.success("Shipment State Synchronized");
    }
  });

  const stats = {
    totalShipments: shipments.length,
    inTransit: shipments.filter((s: any) => s.status === "in-transit").length,
    delivered: shipments.filter((s: any) => s.status === "delivered").length,
    delayed: shipments.filter((s: any) => s.status === "delayed").length,
  };

  const filteredShipments = shipments.filter((shipment) => {
    const matchesSearch = shipment.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         shipment.customer.toLowerCase().includes(searchQuery.toLowerCase());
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
                           <CardTitle className="text-base font-semibold tracking-tight text-slate-900 dark:text-white uppercase truncate max-w-[180px]">{shipment.orderNumber}</CardTitle>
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
                          <div className="flex items-center gap-2">
                             <Truck className="h-3.5 w-3.5 text-slate-400" />
                             <span className="text-[10px] font-semibold uppercase text-slate-500 tracking-widest">{shipment.vehicle}</span>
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
                               <h4 className="text-base font-semibold uppercase tracking-tight text-slate-900 dark:text-white">{vehicle.id}</h4>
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
                               <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest flex items-center gap-1.5">
                                  <Fuel className="h-3 w-3" /> Energy Matrix
                               </p>
                               <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                                     <div className={cn("h-full rounded-full", vehicle.fuelLevel < 30 ? "bg-rose-500" : "bg-blue-600")} style={{ width: `${vehicle.fuelLevel}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold">{vehicle.fuelLevel}%</span>
                               </div>
                            </div>
                            <div className="space-y-1">
                               <p className="text-[9px] font-semibold uppercase text-slate-400 tracking-widest flex items-center gap-1.5">
                                  <Activity className="h-3 w-3" /> Load Factor
                               </p>
                               <div className="flex items-center gap-3">
                                  <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                                     <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(vehicle.currentLoad / vehicle.capacity) * 100}%` }} />
                                  </div>
                                  <span className="text-[10px] font-semibold">{Math.round((vehicle.currentLoad / vehicle.capacity) * 100)}%</span>
                               </div>
                            </div>
                         </div>

                         <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-blue-50 dark:border-blue-900/10 space-y-3">
                            <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                               <span className="text-slate-400">Current Deployment</span>
                               <span className="text-blue-600">{vehicle.driver || "Unassigned"}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-medium text-muted-foreground">
                               <span className="text-slate-400">Operational Location</span>
                               <span className="text-slate-900 dark:text-white">{vehicle.currentLocation || "Sector Alpha"}</span>
                            </div>
                         </div>
                      </div>

                      <div className="mt-6 pt-6 border-t border-blue-50 dark:border-blue-900/10 flex gap-2">
                         <Button variant="ghost" className="flex-1 h-9 rounded-xl text-xs text-muted-foreground text-blue-600 hover:bg-blue-50">Telemetry</Button>
                         <Button variant="ghost" className="flex-1 h-9 rounded-xl text-xs text-muted-foreground text-slate-400 hover:text-blue-600">History</Button>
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
                                     <p className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-tight">{route.name}</p>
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
                               <Badge variant="glass" className="h-5 px-2 text-[9px] font-semibold uppercase">{route.assignedVehicle || "Unassigned"}</Badge>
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
                                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600">
                                     <Navigation className="h-4 w-4" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-blue-600">
                                     <Edit2 className="h-4 w-4" />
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
        <DialogContent className="sm:max-w-[500px] bg-slate-900/95 backdrop-blur-xl border-blue-900/20 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold uppercase tracking-tight">Shipment Telemetry</DialogTitle>
            <DialogDescription className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Real-time coordinates and cargo validation</DialogDescription>
          </DialogHeader>
          {selectedShipment && (
            <div className="grid gap-6 py-6">
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-500/20">
                     <p className="text-[9px] font-semibold uppercase text-blue-400 mb-1">Operational ID</p>
                     <p className="text-sm font-semibold uppercase">{selectedShipment.id}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-blue-600/10 border border-blue-500/20">
                     <p className="text-[9px] font-semibold uppercase text-blue-400 mb-1">State</p>
                     <Badge variant="glass" className="font-semibold text-[9px] h-5">{selectedShipment.status}</Badge>
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="flex items-center gap-3">
                     <MapPin className="h-4 w-4 text-blue-500" />
                     <div className="space-y-0.5">
                        <p className="text-[9px] font-semibold uppercase text-slate-500">Destination Vector</p>
                        <p className="text-xs font-bold text-slate-300">{selectedShipment.destination}</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-3">
                     <User className="h-4 w-4 text-blue-500" />
                     <div className="space-y-0.5">
                        <p className="text-[9px] font-semibold uppercase text-slate-500">Deployed Operator</p>
                        <p className="text-xs font-bold text-slate-300">{selectedShipment.driver}</p>
                     </div>
                  </div>
               </div>

               <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground text-slate-400">Cargo Manifesto</p>
                  <div className="space-y-2 max-h-[120px] overflow-y-auto pr-2">
                     {selectedShipment.items.map((item, i) => (
                        <div key={i} className="flex justify-between items-center p-3 rounded-xl bg-slate-950 border border-blue-900/20">
                           <span className="text-xs font-bold text-slate-300">{item.name}</span>
                           <span className="text-[10px] font-semibold text-blue-500 uppercase">{item.quantity} Units</span>
                        </div>
                     ))}
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium text-muted-foreground">
                     <span className="text-slate-400">Transit Yield</span>
                     <span className="text-blue-500">{selectedShipment.progress}%</span>
                  </div>
                  <Progress value={selectedShipment.progress} className="h-2 [&>div]:bg-blue-600" />
               </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setSelectedShipment(null)} className="h-12 rounded-xl font-semibold uppercase text-xs text-slate-400">Close</Button>
            <Button 
              className="h-12 flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase text-xs"
              onClick={() => { toast.info("Initializing Live Coordinate Stream...") }}
            >
              Track Coordinates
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
                    <Label className="text-xs font-medium">Customer / Consignee</Label>
                    <Input placeholder="e.g. Rajesh Beverages Pvt Ltd" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Destination</Label>
                    <Input placeholder="City, State" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Priority</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Select priority" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Vehicle</Label>
                    <Select>
                      <SelectTrigger><SelectValue placeholder="Assign vehicle" /></SelectTrigger>
                      <SelectContent>
                        {vehicles.map((v: any) => (
                          <SelectItem key={v.id} value={v.id.toString()}>{v.registration} — {v.type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Expected Departure</Label>
                    <Input type="datetime-local" />
                  </div>
                  <div className="col-span-2 space-y-1.5">
                    <Label className="text-xs font-medium">Driver Name</Label>
                    <Input placeholder="e.g. Suresh Kumar" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 px-6 py-4 border-t border-border">
                <Button variant="outline" className="flex-1" onClick={() => setIsNewShipmentOpen(false)}>Cancel</Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    toast.success("Shipment Created", { description: "The shipment has been initialized and is pending dispatch." });
                    setIsNewShipmentOpen(false);
                  }}
                >
                  Create Shipment
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}
