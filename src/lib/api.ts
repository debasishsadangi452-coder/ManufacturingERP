import axios from 'axios';
import * as dummy from './dummyData';

const BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV 
    ? 'http://127.0.0.1:8000' 
    : 'https://manufacturingerp-production.up.railway.app/');

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Demo Mode Flag - If backend is down or explicitly set
const IS_DEMO_MODE = true; 

// Helper to handle fallbacks
const withFallback = async (request: Promise<any>, fallbackData: any) => {
    if (IS_DEMO_MODE) {
        return { data: fallbackData, status: 200 };
    }
    try {
        const response = await request;
        // If empty data and we want to show something in demo, we could fallback here too
        if (Array.isArray(response.data) && response.data.length === 0) {
            return { data: fallbackData, status: 200 };
        }
        return response;
    } catch (error) {
        console.warn('API Failed, using dummy data fallback:', error);
        return { data: fallbackData, status: 200 };
    }
};

// Interceptor to add the Bearer token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Interceptor to handle token expiration
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
                try {
                    const response = await axios.post(`${BASE_URL}api/token/refresh/`, {
                        refresh: refreshToken,
                    });
                    const { access } = response.data;
                    localStorage.setItem('access_token', access);
                    originalRequest.headers.Authorization = `Bearer ${access}`;
                    return api(originalRequest);
                } catch (refreshError) {
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    if (window.location.pathname !== '/login') {
                        window.location.href = '/login';
                    }
                    return Promise.reject(refreshError);
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;

// API Endpoints Functions with Fallbacks

// Inventory
export const getItems = () => withFallback(api.get('/api/inventory/items/'), dummy.DUMMY_ITEMS);
export const createItem = (data: any) => api.post('/api/inventory/items/', data);
export const getWarehouses = () => withFallback(api.get('/api/inventory/warehouses/'), dummy.DUMMY_WAREHOUSES);
export const createWarehouse = (data: any) => api.post('/api/inventory/warehouses/', data);
export const getStock = () => withFallback(api.get('/api/inventory/stock/'), dummy.DUMMY_STOCK);
export const adjustStock = (data: { item: number; warehouse: number; quantity: number }) =>
    api.post('/api/inventory/stock/adjust/', data);

// Production
export const getRecipes = () => withFallback(api.get('/api/production/recipes/'), dummy.DUMMY_RECIPES);
export const createRecipe = (data: { product: number }) => api.post('/api/production/recipes/', data);
export const updateRecipe = (id: number, data: any) => api.patch(`/api/production/recipes/${id}/`, data);
export const deleteRecipe = (id: number) => api.delete(`/api/production/recipes/${id}/`);
export const addRecipeIngredient = (data: { recipe: number; item: number; quantity: number }) =>
    api.post('/api/production/recipe-ingredients/', data);
export const getProductionOrders = () => withFallback(api.get('/api/production/production-orders/'), dummy.DUMMY_PRODUCTION_ORDERS);
export const createProductionOrder = (data: any) => api.post('/api/production/production-orders/', data);
export const startProductionOrder = (id: number) =>
    api.post(`/api/production/production-orders/${id}/start_work/`);
export const completeProductionOrder = (id: number) =>
    api.post(`/api/production/production-orders/${id}/complete/`);
export const updateProductionOrder = (id: number, data: any) =>
    api.patch(`/api/production/production-orders/${id}/`, data);
export const getProductionLines = () => withFallback(api.get('/api/production/lines/'), dummy.DUMMY_LINES);
export const getProjectionDashboard = () => api.get('/api/production/projection/');

// Procurement
export const getVendors = () => withFallback(api.get('/api/procurement/vendors/'), dummy.DUMMY_VENDORS);
export const createVendor = (data: any) => api.post('/api/procurement/vendors/', data);
export const getPurchaseOrders = () => withFallback(api.get('/api/procurement/purchase-orders/'), dummy.DUMMY_PURCHASE_ORDERS);
export const createPurchaseOrder = (data: any) => api.post('/api/procurement/purchase-orders/', data);
export const getPurchaseOrderItems = () => api.get('/api/procurement/purchase-order-items/');
export const createPurchaseOrderItem = (data: any) => api.post('/api/procurement/purchase-order-items/', data);
export const getGoodsReceipts = () => api.get('/api/procurement/goods-receipts/');
export const createGoodsReceipt = (data: any) => api.post('/api/procurement/goods-receipts/', data);
export const getVendorPrices = (params?: { vendor?: number; item?: number }) =>
    api.get('/api/procurement/vendor-prices/', { params });

// Quality
export const getQualityChecks = () => withFallback(api.get('/api/quality/quality-checks/'), dummy.DUMMY_QUALITY_CHECKS);
export const createQualityCheck = (data: any) => api.post('/api/quality/quality-checks/', data);
export const approveQualityCheck = (id: number) => api.post(`/api/quality/quality-checks/${id}/approve/`);
export const rejectQualityCheck = (id: number) => api.post(`/api/quality/quality-checks/${id}/reject/`);

// Sales & Shipments
export const getCustomers = () => withFallback(api.get('/api/sales/customers/'), dummy.DUMMY_CUSTOMERS);
export const createCustomer = (data: any) => api.post('/api/sales/customers/', data);
export const getSalesOrders = () => withFallback(api.get('/api/sales/sales-orders/'), dummy.DUMMY_SALES_ORDERS);
export const createSalesOrder = (data: any) => api.post('/api/sales/sales-orders/', data);
export const getSalesOrderItems = () => api.get('/api/sales/sales-order-items/');
export const createSalesOrderItem = (data: any) => api.post('/api/sales/sales-order-items/', data);
export const getShipments = () => api.get('/api/sales/shipments/');
export const getAvailableInventory = () => withFallback(api.get('/api/sales/sales-orders/available_inventory/'), []);
export const fulfillOrder = (id: number) => api.post(`/api/sales/sales-orders/${id}/fulfill_order/`);
export const markOrderReadyForProduction = (id: number) => api.post(`/api/sales/sales-orders/${id}/mark_ready_for_production/`);

// Maintenance
export const getEquipment = () => withFallback(api.get('/api/maintenance/equipment/'), dummy.DUMMY_EQUIPMENT);
export const createEquipment = (data: any) => api.post('/api/maintenance/equipment/', data);
export const getMaintenanceTasks = () => withFallback(api.get('/api/maintenance/tasks/'), dummy.DUMMY_MAINTENANCE);
export const createMaintenanceTask = (data: any) => api.post('/api/maintenance/tasks/', data);
export const startMaintenanceTask = (id: number) => api.post(`/api/maintenance/tasks/${id}/start/`);
export const completeMaintenanceTask = (id: number) => api.post(`/api/maintenance/tasks/${id}/complete/`);

// Workforce
export const getEmployees = (params?: any) => withFallback(api.get('/api/workforce/employees/', { params }), dummy.DUMMY_EMPLOYEES);
export const getDepartments = () => withFallback(api.get('/api/workforce/departments/'), []);
export const getShifts = () => withFallback(api.get('/api/workforce/shifts/'), []);
export const getWorkforceDashboard = () => withFallback(api.get('/api/workforce/dashboard/'), {});

// Finance
export const getBudgets = (params?: any) => withFallback(api.get('/api/finance/budgets/', { params }), dummy.DUMMY_FINANCE.budgets);
export const getExpenseRequests = (params?: any) => withFallback(api.get('/api/finance/expenses/', { params }), dummy.DUMMY_FINANCE.expenses);
export const getFinancialSummary = () => withFallback(api.get('/api/finance/summaries/'), dummy.DUMMY_FINANCE.summary);
export const getFinanceDashboard = () => withFallback(api.get('/api/finance/summaries/dashboard/'), dummy.DUMMY_FINANCE.summary);

// Core
export const getNotifications = (role: string) => withFallback(api.get(`/api/core/notifications/?role=${role}`), []);
export const markNotificationRead = (id: number) => api.post(`/api/core/notifications/${id}/mark_as_read/`);

// AI Assistant
export const sendAIChat = (message: string, history: {role: string; content: string}[] = []) =>
    api.post('/api/ai/chat/', { message, history });
export const getAIInsights = () => withFallback(api.get('/api/ai/insights/'), []);
