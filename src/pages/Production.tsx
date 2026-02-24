import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Calendar,
  Filter,
  Download,
  Loader2,
  Package,
  CheckCircle,
  Clock,
  Trash2,
  Eye,
  Settings2,
} from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { toast } from "sonner";
import { 
  getRecipes, 
  getProductionOrders, 
  getItems, 
  getWarehouses, 
  createRecipe, 
  addRecipeIngredient, 
  createProductionOrder, 
  completeProductionOrder 
} from "@/lib/api";

export default function Production() {
  const queryClient = useQueryClient();
  const [showAddRecipeModal, setShowAddRecipeModal] = useState(false);
  const [showAddOrderModal, setShowAddOrderModal] = useState(false);
  const [showAddIngredientModal, setShowAddIngredientModal] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  
  // Queries
  const { data: recipes = [], isLoading: recipesLoading } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await getRecipes()).data
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['production-orders'],
    queryFn: async () => (await getProductionOrders()).data
  });

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: async () => (await getItems()).data
  });

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses'],
    queryFn: async () => (await getWarehouses()).data
  });

  // Mutations
  const createRecipeMutation = useMutation({
    mutationFn: createRecipe,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Recipe Created");
      setShowAddRecipeModal(false);
    }
  });

  const createOrderMutation = useMutation({
    mutationFn: createProductionOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      toast.success("Production Order Created");
      setShowAddOrderModal(false);
    }
  });

  const completeOrderMutation = useMutation({
    mutationFn: (id: number) => completeProductionOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['production-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock'] });
      toast.success("Production Completed", { description: "Inventory has been updated automatically." });
    }
  });

  const addIngredientMutation = useMutation({
    mutationFn: addRecipeIngredient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success("Ingredient Added");
      setShowAddIngredientModal(false);
    },
    onError: (error: any) => {
       toast.error("Failed to add ingredient", { description: error.response?.data?.detail || "Something went wrong" });
    }
  });

  // Form States
  const [newRecipe, setNewRecipe] = useState({ product: "" });
  const [newOrder, setNewOrder] = useState({ recipe: "", quantity: 0, warehouse: "" });
  const [newIngredient, setNewIngredient] = useState({ item: "", quantity: 0 });

  const finishedGoods = items.filter((i: any) => i.category === 'finished_good');

  return (
    <MainLayout title="Production Module" subtitle="Manage recipes and manufacturing processes">
      <div className="space-y-6">
        <Tabs defaultValue="orders" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-8 p-1 bg-muted/30">
            <TabsTrigger value="orders">Production Orders</TabsTrigger>
            <TabsTrigger value="recipes">Recipes</TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Planned Batches</h3>
              <Button variant="premium" onClick={() => setShowAddOrderModal(true)}>
                <Plus className="mr-2 h-4 w-4" /> New Order
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ordersLoading ? (
                <div className="col-span-full py-20 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                </div>
              ) : orders.map((order: any) => {
                const recipe = recipes.find((r: any) => r.id === order.recipe);
                const product = items.find((i: any) => i.id === recipe?.product);
                const warehouse = warehouses.find((w: any) => w.id === order.warehouse);
                
                return (
                  <motion.div key={order.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                    <Card variant="glass" className="h-full overflow-hidden border-border/50">
                      <div className={cn(
                        "h-1.5 w-full",
                        order.status === 'completed' ? "bg-success" : "bg-warning"
                      )} />
                      <CardHeader className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-lg">{product?.name || 'Loading...'}</CardTitle>
                            <CardDescription>Batch #ORD-{order.id}</CardDescription>
                          </div>
                          <Badge variant={order.status === 'completed' ? 'success' : 'warning'}>
                            {order.status}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Target Qty:</span>
                          <span className="font-bold">{order.quantity} {product?.unit}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Warehouse:</span>
                          <span>{warehouse?.name || 'Unassigned'}</span>
                        </div>
                        
                        {order.status !== 'completed' && (
                          <Button 
                            className="w-full mt-2" 
                            variant="secondary"
                            onClick={() => completeOrderMutation.mutate(order.id)}
                            disabled={completeOrderMutation.isPending}
                          >
                            {completeOrderMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                            Complete Production
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="recipes" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Standard Formulations</h3>
              <Button variant="outline" onClick={() => setShowAddRecipeModal(true)}>
                <Plus className="mr-2 h-4 w-4" /> Define Recipe
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {recipesLoading ? (
                 <div className="col-span-full py-20 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                </div>
              ) : recipes.map((recipe: any) => {
                const product = items.find((i: any) => i.id === recipe.product);
                return (
                  <Card key={recipe.id} variant="glass" className="border-border/50">
                    <CardHeader className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <Settings2 className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{product?.name || 'Unknown'}</CardTitle>
                          <CardDescription>Recipe ID: {recipe.id}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <Button 
                        variant="ghost" 
                        className="w-full text-xs" 
                        size="sm"
                        onClick={() => {
                          setSelectedRecipe(recipe);
                          setShowAddIngredientModal(true);
                        }}
                      >
                        <Plus className="h-3 w-3 mr-2" /> Add Ingredients
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Order Modal */}
      <AnimatePresence>
        {showAddOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>Plan New Production</CardTitle>
                    <CardDescription>Select a recipe and set the quantity</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Recipe (Product)</Label>
                       <Select onValueChange={(v) => setNewOrder({...newOrder, recipe: v})}>
                         <SelectTrigger><SelectValue placeholder="Choose a recipe" /></SelectTrigger>
                         <SelectContent>
                            {recipes.map((r: any) => {
                              const p = items.find((i: any) => i.id === r.product);
                              return <SelectItem key={r.id} value={r.id.toString()}>{p?.name || `Recipe ${r.id}`}</SelectItem>
                            })}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-2">
                       <Label>Quantity</Label>
                       <Input type="number" onChange={(e) => setNewOrder({...newOrder, quantity: parseInt(e.target.value)})} />
                    </div>
                    <div className="space-y-2">
                       <Label>Fulfillment Warehouse</Label>
                       <Select onValueChange={(v) => setNewOrder({...newOrder, warehouse: v})}>
                         <SelectTrigger><SelectValue placeholder="Select warehouse" /></SelectTrigger>
                         <SelectContent>
                            {warehouses.map((w: any) => (
                              <SelectItem key={w.id} value={w.id.toString()}>{w.name}</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddOrderModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => createOrderMutation.mutate({
                        recipe: parseInt(newOrder.recipe),
                        quantity: newOrder.quantity,
                        warehouse: parseInt(newOrder.warehouse)
                      })} disabled={createOrderMutation.isPending}>
                        {createOrderMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Create Order
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Recipe Modal */}
      <AnimatePresence>
        {showAddRecipeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>New Recipe</CardTitle>
                    <CardDescription>Select the finished product for this recipe</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Finished Product</Label>
                       <Select onValueChange={(v) => setNewRecipe({...newRecipe, product: v})}>
                         <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                         <SelectContent>
                            {finishedGoods.map((p: any) => (
                              <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddRecipeModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => createRecipeMutation.mutate({
                        product: parseInt(newRecipe.product)
                      })} disabled={createRecipeMutation.isPending}>
                        {createRecipeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Create Recipe
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Add Ingredient Modal */}
      <AnimatePresence>
        {showAddIngredientModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
             <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md p-6">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle>Add Ingredient</CardTitle>
                    <CardDescription>
                      Defining contents for recipe #{selectedRecipe?.id}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                       <Label>Material / Item</Label>
                       <Select onValueChange={(v) => setNewIngredient({...newIngredient, item: v})}>
                         <SelectTrigger><SelectValue placeholder="Select material" /></SelectTrigger>
                         <SelectContent>
                            {items.filter((i: any) => i.category !== 'finished_good').map((i: any) => (
                              <SelectItem key={i.id} value={i.id.toString()}>{i.name} ({i.unit})</SelectItem>
                            ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-2">
                       <Label>Quantity per Unit</Label>
                       <Input 
                        type="number" 
                        placeholder="e.g. 0.5" 
                        step="0.01"
                        onChange={(e) => setNewIngredient({...newIngredient, quantity: parseFloat(e.target.value)})} 
                       />
                    </div>
                    <div className="flex gap-3 pt-4">
                      <Button variant="outline" className="flex-1" onClick={() => setShowAddIngredientModal(false)}>Cancel</Button>
                      <Button className="flex-1" onClick={() => addIngredientMutation.mutate({
                        recipe: selectedRecipe.id,
                        item: parseInt(newIngredient.item),
                        quantity: newIngredient.quantity
                      })} disabled={addIngredientMutation.isPending}>
                        {addIngredientMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                        Add to Recipe
                      </Button>
                    </div>
                  </CardContent>
                </Card>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
}

