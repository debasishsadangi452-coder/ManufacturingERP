/**
 * Comprehensive Dummy Data for Demo Mode
 * Used when the backend is unreachable or empty.
 */

export const DUMMY_ITEMS = [
  { id: 1, name: "Premium Cola Syrup", unit: "Liters", category: "raw_material", is_finished_good: false },
  { id: 2, name: "Carbonated Water", unit: "Liters", category: "raw_material", is_finished_good: false },
  { id: 3, name: "Aluminum Cans (330ml)", unit: "Units", category: "raw_material", is_finished_good: false },
  { id: 4, name: "Sugar / Sweetener", unit: "Kg", category: "raw_material", is_finished_good: false },
  { id: 101, name: "FreshFizz Classic Cola", unit: "Cases", category: "finished_good", is_finished_good: true },
  { id: 102, name: "FreshFizz Diet Sparkle", unit: "Cases", category: "finished_good", is_finished_good: true },
  { id: 103, name: "Lemon Lime Blast", unit: "Cases", category: "finished_good", is_finished_good: true },
];

export const DUMMY_WAREHOUSES = [
  { id: 1, name: "Main Production Silo", location: "Sector A-1" },
  { id: 2, name: "Raw Material Annex", location: "Sector B-4" },
  { id: 3, name: "Finished Goods Cold Storage", location: "Sector C-2" },
];

export const DUMMY_STOCK = [
  { id: 1, item: 1, warehouse: 2, quantity: 4500 },
  { id: 2, item: 2, warehouse: 1, quantity: 12000 },
  { id: 3, item: 3, warehouse: 2, quantity: 85000 },
  { id: 4, item: 4, warehouse: 2, quantity: 1200 },
  { id: 5, item: 101, warehouse: 3, quantity: 450 },
  { id: 6, item: 102, warehouse: 3, quantity: 120 },
];

export const DUMMY_RECIPES = [
  { 
    id: 1, 
    product: 101, 
    product_name: "FreshFizz Classic Cola",
    ingredients: [
      { id: 1, item: 1, item_name: "Premium Cola Syrup", quantity: 0.1 },
      { id: 2, item: 2, item_name: "Carbonated Water", quantity: 0.9 },
      { id: 3, item: 3, item_name: "Aluminum Cans", quantity: 24 },
    ]
  },
  { 
    id: 2, 
    product: 102, 
    product_name: "FreshFizz Diet Sparkle",
    ingredients: [
      { id: 4, item: 1, item_name: "Diet Syrup", quantity: 0.1 },
      { id: 5, item: 2, item_name: "Carbonated Water", quantity: 0.9 },
    ]
  }
];

export const DUMMY_PRODUCTION_ORDERS = [
  { 
    id: 202401, 
    recipe: 1, 
    recipe_name: "FreshFizz Classic Cola",
    quantity: 5000, 
    status: "running", 
    line: 1, 
    start_time: new Date().toISOString(),
    warehouse: 3
  },
  { 
    id: 202402, 
    recipe: 2, 
    recipe_name: "FreshFizz Diet Sparkle",
    quantity: 3000, 
    status: "scheduled", 
    line: 2, 
    start_time: new Date(Date.now() + 86400000).toISOString(),
    warehouse: 3
  },
  { 
    id: 202403, 
    recipe: 1, 
    recipe_name: "FreshFizz Classic Cola",
    quantity: 10000, 
    status: "completed", 
    line: 1, 
    start_time: new Date(Date.now() - 86400000).toISOString(),
    end_time: new Date(Date.now() - 72000000).toISOString(),
    warehouse: 3
  },
];

export const DUMMY_LINES = [
  { id: 1, name: "Bottling Line A", location: "Hall 1", capacity: 1200, is_active: true },
  { id: 2, name: "Canning Line B", location: "Hall 1", capacity: 2500, is_active: true },
  { id: 3, name: "Mixing Station C", location: "Hall 2", capacity: 5000, is_active: false },
];

export const DUMMY_CUSTOMERS = [
  { id: 1, name: "SuperMart Global", email: "procurement@supermart.com" },
  { id: 2, name: "QuickStop Gas Stations", email: "orders@quickstop.com" },
];

export const DUMMY_SALES_ORDERS = [
  { 
    id: 5001, 
    customer: 1, 
    customer_name: "SuperMart Global",
    status: "pending", 
    created_at: new Date().toISOString(),
    items: [{ id: 1, item: 101, item_name: "FreshFizz Classic Cola", quantity: 1000 }]
  },
  { 
    id: 5002, 
    customer: 2, 
    customer_name: "QuickStop Gas Stations",
    status: "shipped", 
    created_at: new Date(Date.now() - 172800000).toISOString(),
    items: [{ id: 2, item: 102, item_name: "FreshFizz Diet Sparkle", quantity: 500 }]
  },
];

export const DUMMY_VENDORS = [
  { id: 1, name: "AluTech Packaging", contact_name: "John Doe" },
  { id: 2, name: "Global Sweeteners Inc", contact_name: "Jane Smith" },
];

export const DUMMY_PURCHASE_ORDERS = [
  { id: 8001, vendor: 1, vendor_name: "AluTech Packaging", status: "received", total_amount: 15000 },
  { id: 8002, vendor: 2, vendor_name: "Global Sweeteners Inc", status: "pending", total_amount: 4500 },
];

export const DUMMY_QUALITY_CHECKS = [
  { id: 1, order: 202403, inspector: "Admin", status: "passed", parameters: { brix: 10.5, co2: 3.8, ph: 3.2 } },
];

export const DUMMY_EQUIPMENT = [
  { id: 1, name: "Industrial Mixer XP", line: 1, status: "operational" },
  { id: 2, name: "High-Speed Canner", line: 2, status: "maintenance" },
];

export const DUMMY_MAINTENANCE = [
  { id: 1, equipment: 2, task_type: "preventive", priority: "medium", status: "scheduled", description: "Filter replacement" },
];

export const DUMMY_EMPLOYEES = [
  { id: 1, first_name: "Alex", last_name: "Operator", role: "production", department: "Assembly" },
  { id: 2, first_name: "Sarah", last_name: "Manager", role: "admin", department: "Management" },
];

export const DUMMY_FINANCE = {
  budgets: [
    { id: 1, department: "Production", amount: 500000, spent: 320000 },
    { id: 2, department: "Maintenance", amount: 50000, spent: 12000 },
  ],
  expenses: [
    { id: 1, description: "New Mixer Part", amount: 2500, status: "approved" },
  ],
  summary: {
    revenue: 1250000,
    costs: 840000,
    profit: 410000
  }
};

export const DUMMY_INVENTORY_REQUESTS = [
  { 
    id: 1, 
    item: 1, 
    item_name: "Premium Cola Syrup", 
    quantity: 1000, 
    warehouse: 2, 
    warehouse_name: "Raw Material Annex", 
    status: "pending", 
    production_order: 202401 
  },
  { 
    id: 2, 
    item: 3, 
    item_name: "Aluminum Cans (330ml)", 
    quantity: 50000, 
    warehouse: 2, 
    warehouse_name: "Raw Material Annex", 
    status: "pending", 
    production_order: 202402 
  },
];

