import axios from 'axios';

const BASE_URL = 'https://manufacturingerp-production.up.railway.app';

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor to add the Bearer token to requests
api.interceptors.request.use(
    (config) => {
        console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, config.data || '');
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        console.error('[API Request Error]', error);
        return Promise.reject(error);
    }
);

// Interceptor to handle token expiration
api.interceptors.response.use(
    (response) => {
        console.log(`[API Response] ${response.status} ${response.config.url}`, response.data);
        return response;
    },
    async (error) => {
        const originalRequest = error.config;
        console.error(`[API Error] ${error.response?.status || 'Network Error'} ${originalRequest.url}`, error.response?.data || error.message);

        if (error.response?.status === 401 && !originalRequest._retry) {
            console.log('[API] Attempting token refresh...');
            originalRequest._retry = true;
            const refreshToken = localStorage.getItem('refresh_token');
            if (refreshToken) {
                try {
                    const response = await axios.post(`${BASE_URL}/api/token/refresh/`, {
                        refresh: refreshToken,
                    });
                    const { access } = response.data;
                    console.log('[API] Token refreshed successfully');
                    localStorage.setItem('access_token', access);
                    originalRequest.headers.Authorization = `Bearer ${access}`;
                    return api(originalRequest);
                } catch (refreshError) {
                    console.error('[API] Refresh token expired or invalid', refreshError);
                    // Refresh token expired or invalid
                    localStorage.removeItem('access_token');
                    localStorage.removeItem('refresh_token');
                    window.location.href = '/login';
                    return Promise.reject(refreshError);
                }
            } else {
                console.warn('[API] No refresh token found, redirecting to login');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;

// API Endpoints Functions

// Auth
export const login = (data: any) => api.post('/api/token/', data);

// Inventory
export const getItems = () => api.get('/api/inventory/items/');
export const createItem = (data: any) => api.post('/api/inventory/items/', data);
export const getWarehouses = () => api.get('/api/inventory/warehouses/');
export const createWarehouse = (data: any) => api.post('/api/inventory/warehouses/', data);
export const getStock = () => api.get('/api/inventory/stock/');
export const adjustStock = (data: { item: number; warehouse: number; quantity: number }) =>
    api.post('/api/inventory/stock/adjust/', data);

// Production
export const getRecipes = () => api.get('/api/production/recipes/');
export const createRecipe = (data: { product: number }) => api.post('/api/production/recipes/', data);
export const addRecipeIngredient = (data: { recipe: number; item: number; quantity: number }) =>
    api.post('/api/production/recipe-ingredients/', data);
export const getProductionOrders = () => api.get('/api/production/production-orders/');
export const createProductionOrder = (data: { recipe: number; quantity: number; warehouse: number }) =>
    api.post('/api/production/production-orders/', data);
export const completeProductionOrder = (id: number) =>
    api.post(`/api/production/production-orders/${id}/complete/`);
