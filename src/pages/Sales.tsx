import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Search,
  Plus,
  ArrowRight,
  CheckCircle,
  Truck,
  Box,
  AlertTriangle,
  Loader2,
  Building2,
  Calendar,
  X,
  Target,
} from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getCustomers, 
  getSalesOrders, 
  createSalesOrder, 
  getAvailableInventory,
  getShipments,
  createCustomer,
  fulfillOrder,
  partialFulfillOrder,
  updateShipment
} from "@/lib/api";
import { useAuth } from '@/contexts/AuthContext';

const Sales = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'crm' | 'logistics'>('inventory');
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPartialModal, setShowPartialModal] = useState(false);
  const [partialOrder, setPartialOrder] = useState<any>(null);
  const [partialQtys, setPartialQtys] = useState<Record<number, number>>({});

  // Form State for Sales Order
  const [newOrder, setNewOrder] = useState({
    customer: "",
    items: [{ item: "", quantity: 0 }]
  });

  const [newCustomer, setNewCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    address: ""
  });

  // Queries
  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => (await getCustomers()).data
  });

  const { data: salesOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['sales-orders'],
    queryFn: async () => (await getSalesOrders()).data
  });

  const { data: inventory = [], isLoading: invLoading } = useQuery({
    queryKey: ['available-inventory'],
    queryFn: async () => (await getAvailableInventory()).data
  });

  const { data: shipments = [] } = useQuery({
    queryKey: ['shipments'],
    queryFn: async () => (await getShipments()).data
  });

  // Mutations
  const createOrderMutation = useMutation({
    mutationFn: createSalesOrder,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] }); 
      toast.success("Sales Order Created", {
        description: "Stock levels checked. Automated requests sent to Inventory (Materials) and Production (Batches) if required."
      });
      setShowCreateOrder(false);
      setNewOrder({ customer: "", items: [{ item: "", quantity: 0 }] });
    },
    onError: (err: any) => {
      const errorDetail = err.response?.data?.error || err.response?.data?.detail || "Please check your inputs and try again.";
      toast.error("Order Creation Failed", { description: errorDetail });
    }
  });

  const createCustomerMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success("Customer Added", { description: "New customer profile has been created." });
      setShowAddCustomer(false);
      setNewCustomer({ name: "", email: "", phone: "", address: "" });
    },
    onError: (err: any) => {
      toast.error("Failed to add customer", { description: err.response?.data?.detail || "Check your inputs" });
    }
  });

  const fulfillOrderMutation = useMutation({
    mutationFn: (id: number) => fulfillOrder(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['available-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      toast.success("Order Fulfilled & Delivered!", {
        description: res.data.message
      });
    },
    onError: (err: any) => {
      const detail = err.response?.data?.details?.join('\n') || err.response?.data?.error || "Order cannot be fulfilled yet. Ensure production is complete and quality-approved.";
      toast.error("Fulfillment Failed", { description: detail });
    }
  });

  const partialFulfillMutation = useMutation({
    mutationFn: ({ id, items }: { id: number; items: { order_item_id: number; ship_qty: number }[] }) =>
      partialFulfillOrder(id, items),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['available-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      setShowPartialModal(false);
      setPartialOrder(null);
      const data = res.data;
      toast.success(data.status === 'delivered' ? '🎉 Order Fully Delivered!' : '📦 Partial Shipment Sent', {
        description: data.message + (data.remaining?.length ? ` Remaining: ${data.remaining.join(', ')}` : '')
      });
    },
    onError: (err: any) => {
      const detail = err.response?.data?.error || "Partial fulfillment failed.";
      toast.error("Partial Ship Failed", { description: detail });
    }
  });

  const updateShipmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => updateShipment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipments'] });
      toast.success("Shipment Updated", { description: "Logistics tracking optimized." });
    },
    onError: (err: any) => {
      toast.error("Failed to update shipment", { description: err.response?.data?.error || "Error saving status." });
    }
  });

  const openPartialModal = (order: any) => {
    setPartialOrder(order);
    // Pre-fill with remaining quantities
    const initial: Record<number, number> = {};
    order.items?.forEach((item: any) => { 
        initial[item.id] = Math.max(0, item.quantity - (item.shipped_quantity || 0)); 
    });
    setPartialQtys(initial);
    setShowPartialModal(true);
  };

  const handleAddItem = () => {
    setNewOrder({ ...newOrder, items: [...newOrder.items, { item: "", quantity: 0 }] });
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const list = [...newOrder.items];
    (list[index] as any)[field] = value;
    setNewOrder({ ...newOrder, items: list });
  };

  const statusColors: any = {
    pending: "bg-warning/20 text-warning border-warning/30",
    confirmed: "bg-info/20 text-info border-info/30",
    shipped: "bg-primary/20 text-primary border-primary/30",
    delivered: "bg-success/20 text-success border-success/30",
    cancelled: "bg-destructive/20 text-destructive border-destructive/30",
  };

  const stats = {
    totalRevenue: salesOrders.reduce((acc: number, o: any) => acc + parseFloat(o.total_amount || 0), 0),
    activeOrders: salesOrders.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled').length,
    vesselsAvailable: inventory.filter((i: any) => i.available_for_sales > 0).length,
    customersCount: customers.length,
  };

  return (
    <MainLayout title="Sales & Logistics Hub" subtitle="Manage quality-approved stock and fulfillment">
      <div className="space-y-6">
        {/* Stats Section */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Pipeline Value", value: `$${(stats.totalRevenue / 1000).toFixed(1)}K`, icon: DollarSign, color: "text-success bg-success/10" },
            { label: "Active Orders", value: stats.activeOrders, icon: ShoppingCart, color: "text-warning bg-warning/10" },
            { label: "Approved Stock Items", value: stats.vesselsAvailable, icon: Box, color: "text-primary bg-primary/10" },
            { label: "Total Customers", value: stats.customersCount, icon: Users, color: "text-info bg-info/10" },
          ].map((stat, idx) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.1 }}>
              <Card variant="glass" className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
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

        {/* Tab Navigation */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex p-1 bg-muted/20 backdrop-blur-md rounded-xl border border-border/50">
            <Button 
                variant={activeTab === 'inventory' ? 'secondary' : 'ghost'} 
                size="sm" 
                onClick={() => setActiveTab('inventory')}
                className="gap-2"
            >
                <Package className="h-4 w-4" /> Approved Stock
            </Button>
            <Button 
                variant={activeTab === 'orders' ? 'secondary' : 'ghost'} 
                size="sm" 
                onClick={() => setActiveTab('orders')}
                className="gap-2"
            >
                <ShoppingCart className="h-4 w-4" /> Sales Orders
            </Button>
            <Button 
                variant={activeTab === 'logistics' ? 'secondary' : 'ghost'} 
                size="sm" 
                onClick={() => setActiveTab('logistics')}
                className="gap-2"
            >
                <Truck className="h-4 w-4" /> Logistics
            </Button>
            <Button 
                variant={activeTab === 'crm' ? 'secondary' : 'ghost'} 
                size="sm" 
                onClick={() => setActiveTab('crm')}
                className="gap-2"
            >
                <Users className="h-4 w-4" /> Customers
            </Button>
          </div>
          <div className="flex gap-2">
            {activeTab === 'crm' && (
              <Button variant="outline" onClick={() => setShowAddCustomer(true)}>
                <Plus className="mr-2 h-4 w-4" /> Add Customer
              </Button>
            )}
            <Button variant="premium" className="shadow-lg shadow-primary/20" onClick={() => setShowCreateOrder(true)}>
              <Plus className="mr-2 h-4 w-4" /> New Sales Order
            </Button>
          </div>
        </div>

        {/* Dynamic Content */}
        <AnimatePresence mode="wait">
          {activeTab === 'inventory' && (
            <motion.div key="inv" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <Card variant="glass">
                <CardHeader>
                  <CardTitle>Ready for Sale</CardTitle>
                  <CardDescription>Items that have passed quality inspection and are present in inventory.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product Item</th>
                        <th>Quality Status</th>
                        <th>Available for Sales</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invLoading ? (
                        <tr><td colSpan={4} className="text-center py-20"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></td></tr>
                      ) : (
                        inventory.map((item: any) => (
                          <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                            <td className="font-medium text-foreground">{item.name}</td>
                            <td>
                              <Badge variant="success" className="bg-success/10 text-success border-success/30">
                                <CheckCircle className="h-3 w-3 mr-1" /> Quality Passed
                              </Badge>
                            </td>
                            <td>
                                <div className="flex items-center gap-2">
                                    <span className={cn("font-bold px-2 py-0.5 rounded", item.available_for_sales > 0 ? "text-primary bg-primary/10" : "text-destructive bg-destructive/10")}>
                                        {item.available_for_sales} {item.unit && item.unit !== '0' ? item.unit : ''}
                                    </span>
                                    {item.available_for_sales <= 0 && (
                                        <Badge variant="glass" className="text-[10px]">Awaiting Production</Badge>
                                    )}
                                </div>
                            </td>
                            <td className="text-right">
                              <Button variant="ghost" size="sm" onClick={() => {
                                  setNewOrder({ customer: "", items: [{ item: item.id.toString(), quantity: 1 }] });
                                  setShowCreateOrder(true);
                              }}>
                                Create Order <ArrowRight className="ml-2 h-3 w-3" />
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div key="orders" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              {/* Status flow legend */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/20 rounded-xl px-4 py-2 border border-border/30">
                <span className="font-semibold text-foreground">Order Flow:</span>
                <span className="px-2 py-0.5 rounded bg-warning/20 text-warning font-bold">PENDING</span>
                <span>→</span>
                <span className="px-2 py-0.5 rounded bg-info/20 text-info font-bold">CONFIRMED</span>
                <span className="text-[10px]">(inventory prepares)</span>
                <span>→</span>
                <span className="px-2 py-0.5 rounded bg-primary/20 text-primary font-bold">SHIPPED</span>
                <span className="text-[10px]">(production + QC done)</span>
                <span>→</span>
                <span className="px-2 py-0.5 rounded bg-success/20 text-success font-bold">DELIVERED</span>
              </div>

              <Card variant="glass">
                <CardContent className="p-0">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordersLoading ? (
                        <tr><td colSpan={7} className="text-center py-20"><Loader2 className="h-8 w-8 animate-spin mx-auto opacity-20" /></td></tr>
                      ) : salesOrders.length === 0 ? (
                        <tr><td colSpan={7} className="text-center py-16 text-muted-foreground">No orders yet</td></tr>
                      ) : (
                        salesOrders.map((order: any) => (
                          <tr key={order.id}>
                            <td className="font-bold text-foreground">SO-{order.id}</td>
                            <td className="text-muted-foreground">{order.customer_name}</td>
                            <td>
                              <div className="text-xs space-y-0.5">
                                {order.items?.map((item: any) => (
                                  <div key={item.id} className="text-muted-foreground">
                                    {item.item_name} <span className="font-semibold text-foreground">×{item.quantity}</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td className="font-semibold text-foreground">${order.total_amount}</td>
                            <td>
                              <Badge className={statusColors[order.status] || ""}>
                                {order.status.toUpperCase()}
                              </Badge>
                            </td>
                            <td className="text-sm text-muted-foreground">
                              {new Date(order.created_at).toLocaleDateString()}
                            </td>
                            <td className="text-right">
                              {order.status === 'pending' && (
                                <span className="text-xs text-muted-foreground italic">Awaiting inventory prep</span>
                              )}
                              {order.status === 'confirmed' && (
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    size="sm"
                                    variant="default"
                                    className="h-7 text-xs gap-1 bg-success/80 hover:bg-success"
                                    disabled={fulfillOrderMutation.isPending}
                                    onClick={() => fulfillOrderMutation.mutate(order.id)}
                                  >
                                    {fulfillOrderMutation.isPending
                                      ? <Loader2 className="h-3 w-3 animate-spin" />
                                      : <Truck className="h-3 w-3" />
                                    }
                                    Full Ship
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs gap-1 border-warning/50 text-warning hover:bg-warning/10"
                                    onClick={() => openPartialModal(order)}
                                  >
                                    <Package className="h-3 w-3" />
                                    Partial Ship
                                  </Button>
                                </div>
                              )}
                              {order.status === 'shipped' && (
                                <div className="flex gap-1 justify-end">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs gap-1 border-warning/50 text-warning hover:bg-warning/10"
                                    onClick={() => openPartialModal(order)}
                                  >
                                    <Package className="h-3 w-3" />
                                    Partial Ship
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="default"
                                    className="h-7 text-xs gap-1 bg-primary/80 hover:bg-primary"
                                    disabled={fulfillOrderMutation.isPending}
                                    onClick={() => fulfillOrderMutation.mutate(order.id)}
                                  >
                                    <CheckCircle className="h-3 w-3" />
                                    Complete Order
                                  </Button>
                                </div>
                              )}
                              {order.status === 'delivered' && (
                                <span className="text-xs text-success flex items-center gap-1 justify-end">
                                  <CheckCircle className="h-3 w-3" /> Completed
                                </span>
                              )}
                              {order.status === 'cancelled' && (
                                <span className="text-xs text-destructive">Cancelled</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {activeTab === 'logistics' && (
            <motion.div key="log" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <div className="grid gap-4 lg:grid-cols-2">
                    {shipments.map((ship: any) => (
                        <Card key={ship.id} variant="glass" className="p-5 border-l-4 border-l-primary">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-lg">Shipment #{ship.id}</h3>
                                    <p className="text-xs text-muted-foreground uppercase tracking-widest">Order SO-{ship.sales_order}</p>
                                </div>
                                <Badge variant="secondary" className="bg-primary/10 text-primary">
                                    {ship.status.replace('-', ' ').toUpperCase()}
                                </Badge>
                            </div>
                            <div className="space-y-3 mb-6">
                                <div className="flex items-center gap-3 text-sm">
                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-foreground">Destination: {ship.warehouse_name || "Fizz Warehouse"}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Truck className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-foreground">Carrier: {ship.vehicle || "TATA Ace #BR540"}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-foreground">ETA: {ship.estimated_arrival || "Pending"}</span>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                                    <span>Progress</span>
                                    <span>{ship.progress}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-muted/30 rounded-full overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }} 
                                        animate={{ width: `${ship.progress}%` }} 
                                        className="h-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" 
                                    />
                                </div>
                            </div>
                            
                            {/* Actions */}
                            {ship.status !== 'delivered' && (
                                <div className="mt-4 pt-4 border-t border-border/20 flex gap-2 justify-end">
                                    <Button 
                                        variant="outline" 
                                        size="sm" 
                                        className="h-7 text-xs flex-1"
                                        onClick={() => updateShipmentMutation.mutate({ 
                                            id: ship.id, 
                                            data: { progress: Math.min(100, ship.progress + 25) } 
                                        })}
                                        disabled={updateShipmentMutation.isPending || ship.progress >= 100}
                                    >
                                        +25% Progress
                                    </Button>
                                    <Button 
                                        variant="default" 
                                        size="sm" 
                                        className="h-7 text-xs bg-success hover:bg-success/90 text-white flex-1"
                                        onClick={() => updateShipmentMutation.mutate({ 
                                            id: ship.id, 
                                            data: { status: 'delivered', progress: 100 } 
                                        })}
                                        disabled={updateShipmentMutation.isPending}
                                    >
                                        <CheckCircle className="h-3 w-3 mr-1" /> Mark Delivered
                                    </Button>
                                </div>
                            )}
                        </Card>
                    ))}
                    {shipments.length === 0 && (
                        <div className="col-span-full py-20 text-center opacity-40">
                            <Truck className="h-12 w-12 mx-auto mb-4" />
                            <p>No active shipments found</p>
                        </div>
                    )}
                </div>
            </motion.div>
          )}

          {activeTab === 'crm' && (
            <motion.div key="crm" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
               <Card variant="glass">
                   <CardContent className="p-0">
                       <table className="data-table">
                           <thead>
                               <tr>
                                   <th>Customer Name</th>
                                   <th>Email</th>
                                   <th>Phone</th>
                                   <th className="text-right">Total Orders</th>
                               </tr>
                           </thead>
                           <tbody>
                               {customers.map((c: any) => (
                                   <tr key={c.id}>
                                       <td className="font-medium text-foreground">{c.name}</td>
                                       <td className="text-muted-foreground">{c.email}</td>
                                       <td className="text-muted-foreground">{c.phone}</td>
                                       <td className="text-right font-bold">
                                           {salesOrders.filter((o: any) => o.customer === c.id).length}
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                       </table>
                   </CardContent>
               </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Create Order Modal */}
        <AnimatePresence>
            {showCreateOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0, y: 20 }} 
                        animate={{ scale: 1, opacity: 1, y: 0 }} 
                        className="w-full max-w-xl"
                    >
                        <Card variant="glass" className="shadow-2xl border-primary/20">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle>Generate Sales Order</CardTitle>
                                    <CardDescription>If stock is insufficient, notifications will be triggered for Production.</CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setShowCreateOrder(false)}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Customer</Label>
                                    <Select onValueChange={(v) => setNewOrder({...newOrder, customer: v})}>
                                        <SelectTrigger><SelectValue placeholder="Select Customer" /></SelectTrigger>
                                        <SelectContent>
                                            {customers.map((c: any) => (
                                                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label>Order Items</Label>
                                        <Button variant="outline" size="sm" onClick={handleAddItem}>
                                            <Plus className="h-3 w-3 mr-1" /> Add
                                        </Button>
                                    </div>
                                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                                        {newOrder.items.map((item, idx) => (
                                            <div key={idx} className="grid grid-cols-12 gap-3 items-end bg-muted/20 p-3 rounded-xl border border-border/50">
                                                <div className="col-span-7 space-y-1">
                                                    <Label className="text-[10px] uppercase text-muted-foreground">Select SKU</Label>
                                                    <Select onValueChange={(v) => handleItemChange(idx, 'item', v)}>
                                                        <SelectTrigger><SelectValue placeholder="Item" /></SelectTrigger>
                                                        <SelectContent>
                                                            {inventory.map((i: any) => (
                                                                <SelectItem key={i.id} value={i.id.toString()}>{i.name} ({i.available_for_sales} free)</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="col-span-4 space-y-1">
                                                    <Label className="text-[10px] uppercase text-muted-foreground">Qty</Label>
                                                    <Input 
                                                        type="number" 
                                                        placeholder="0"
                                                        value={item.quantity}
                                                        onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value))}
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <Button 
                                                        variant="ghost" 
                                                        size="icon" 
                                                        className="text-destructive h-9 w-9"
                                                        onClick={() => setNewOrder({...newOrder, items: newOrder.items.filter((_, i) => i !== idx)})}
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="pt-4 border-t border-border/50">
                                    <Button 
                                        variant="premium" 
                                        className="w-full h-11" 
                                        disabled={createOrderMutation.isPending}
                                        onClick={() => {
                                            if (!newOrder.customer) {
                                                toast.error("Validation Error", { description: "Please select a customer." });
                                                return;
                                            }
                                            const validItems = newOrder.items.filter(i => i.item && i.quantity > 0);
                                            if (validItems.length === 0) {
                                                toast.error("Validation Error", { description: "Please add at least one item with a quantity > 0." });
                                                return;
                                            }
                                            createOrderMutation.mutate({
                                                customer: parseInt(newOrder.customer),
                                                items: validItems.map(i => ({ item: parseInt(i.item), quantity: i.quantity }))
                                            });
                                        }}
                                    >
                                        {createOrderMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
                                        Generate Order & Notify Teams
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Add Customer Modal */}
        <AnimatePresence>
            {showAddCustomer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0, y: 20 }} 
                        animate={{ scale: 1, opacity: 1, y: 0 }} 
                        className="w-full max-w-md"
                    >
                        <Card variant="glass">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle>Add New Customer</CardTitle>
                                    <CardDescription>Register a new client for sales and tracking.</CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setShowAddCustomer(false)}>
                                    <X className="h-4 w-4" />
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Customer Name</Label>
                                    <Input 
                                        placeholder="Full Name" 
                                        value={newCustomer.name}
                                        onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Email Address</Label>
                                    <Input 
                                        type="email"
                                        placeholder="email@example.com" 
                                        value={newCustomer.email}
                                        onChange={(e) => setNewCustomer({...newCustomer, email: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Phone Number</Label>
                                    <Input 
                                        placeholder="+1 (555) 000-0000" 
                                        value={newCustomer.phone}
                                        onChange={(e) => setNewCustomer({...newCustomer, phone: e.target.value})}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Billing Address</Label>
                                    <Input 
                                        placeholder="123 Street, City, Country" 
                                        value={newCustomer.address}
                                        onChange={(e) => setNewCustomer({...newCustomer, address: e.target.value})}
                                    />
                                </div>
                                <div className="pt-4 border-t border-border/50">
                                    <Button 
                                        className="w-full h-11" 
                                        disabled={createCustomerMutation.isPending}
                                        onClick={() => createCustomerMutation.mutate(newCustomer)}
                                    >
                                        {createCustomerMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Plus className="mr-2 h-4 w-4" />}
                                        Save Customer
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Partial Fulfillment Modal */}
        <AnimatePresence>
          {showPartialModal && partialOrder && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                className="w-full max-w-lg"
              >
                <Card variant="glass" className="border border-border/50 shadow-2xl">
                  <CardHeader className="flex flex-row items-start justify-between pb-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-warning" />
                        Partial Shipment — SO-{partialOrder.id}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        Set the quantity to ship now for each item. Leave 0 to skip an item.
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setShowPartialModal(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Customer */}
                    <div className="flex items-center gap-2 bg-muted/20 rounded-lg px-3 py-2 border border-border/30">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm font-medium">{partialOrder.customer_name}</span>
                    </div>

                    {/* Items */}
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {partialOrder.items?.map((item: any) => {
                        const avail = inventory.find((i: any) => i.id === item.item)?.available_for_sales ?? '?';
                        const shipped = item.shipped_quantity || 0;
                        const remaining = Math.max(0, item.quantity - shipped);
                        
                        // Hide items that are fully shipped
                        if (remaining <= 0) return null;

                        const shipQty = partialQtys[item.id] ?? remaining;
                        const isShortfall = typeof avail === 'number' && avail < remaining;
                        return (
                          <div key={item.id} className={cn(
                            "rounded-xl border p-3 space-y-2",
                            isShortfall ? "border-warning/40 bg-warning/5" : "border-border/30 bg-muted/10"
                          )}>
                            {/* Item name + ordered */}
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-sm">{item.item_name}</span>
                              <div className="text-right flex flex-col items-end">
                                <span className="text-[10px] text-muted-foreground">Original: {item.quantity} | Total Shipped: {shipped}</span>
                                <span className="text-xs text-muted-foreground mt-0.5">Remaining: <strong className="text-foreground">{remaining}</strong></span>
                              </div>
                            </div>
                            {/* Availability badge */}
                            <div className="flex items-center gap-2 text-xs">
                              <span className={cn(
                                "px-2 py-0.5 rounded font-bold",
                                typeof avail === 'number' && avail >= remaining
                                  ? "bg-success/10 text-success"
                                  : "bg-warning/10 text-warning"
                              )}>
                                {avail} available in stock
                              </span>
                              {isShortfall && (
                                <span className="text-warning text-[10px]">⚠ Stock below remaining qty</span>
                              )}
                            </div>
                            {/* Quantity input */}
                            <div className="flex items-center gap-3">
                              <label className="text-[10px] uppercase text-muted-foreground font-bold w-20 shrink-0">Ship Now</label>
                              <Input
                                type="number"
                                min={0}
                                max={remaining}
                                value={shipQty}
                                onChange={(e) => setPartialQtys(prev => ({
                                  ...prev,
                                  [item.id]: Math.min(Math.max(0, parseFloat(e.target.value) || 0), remaining)
                                }))}
                                className="h-8 text-sm"
                              />
                              <span className="text-xs text-muted-foreground shrink-0">/ {remaining}</span>
                              {shipQty < remaining && shipQty > 0 && (
                                <span className="text-[10px] text-warning whitespace-nowrap">
                                  {remaining - shipQty} left over
                                </span>
                              )}
                              {shipQty === 0 && (
                                <span className="text-[10px] text-destructive whitespace-nowrap">Skipped</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Summary preview */}
                    <div className="rounded-xl bg-muted/20 border border-border/20 px-3 py-2 text-xs text-muted-foreground space-y-1">
                      <p className="font-semibold text-foreground text-[11px] uppercase tracking-wide">Shipment Preview</p>
                      {partialOrder.items?.map((item: any) => {
                        const shipped = item.shipped_quantity || 0;
                        const remaining = Math.max(0, item.quantity - shipped);
                        if (remaining <= 0) return null;
                        const q = partialQtys[item.id] ?? 0;
                        return (
                          <div key={item.id} className="flex justify-between">
                            <span>{item.item_name}</span>
                            <span className={cn("font-bold", q > 0 ? "text-success" : "text-destructive")}>
                              {q > 0 ? `Ship ${q}` : 'Skip'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Submit */}
                    <div className="pt-2 flex gap-2">
                      <Button variant="outline" className="flex-1" onClick={() => setShowPartialModal(false)}>
                        Cancel
                      </Button>
                      <Button
                        variant="default"
                        className="flex-1 bg-warning/80 hover:bg-warning text-background"
                        disabled={partialFulfillMutation.isPending}
                        onClick={() => {
                          const items = (partialOrder.items || [])
                            .map((item: any) => ({
                              order_item_id: item.id,
                              ship_qty: partialQtys[item.id] ?? 0
                            }))
                            .filter((i: any) => i.ship_qty > 0);

                          if (items.length === 0) {
                            toast.error("No quantities set", { description: "Enter at least one item quantity to ship." });
                            return;
                          }
                          partialFulfillMutation.mutate({ id: partialOrder.id, items });
                        }}
                      >
                        {partialFulfillMutation.isPending
                          ? <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          : <Truck className="h-4 w-4 mr-2" />
                        }
                        Confirm Partial Shipment
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </MainLayout>
  );
};

export default Sales;
