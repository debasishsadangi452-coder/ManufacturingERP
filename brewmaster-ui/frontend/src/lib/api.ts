import axios from 'axios';

// Solinst branch: the build is served by Django, so production calls the same
// origin ('' = relative /api/...). VITE_API_URL still overrides it if set.
export const BASE_URL: string = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV
    ? 'http://127.0.0.1:8000'
    : '');

const api = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Interceptor to add the Bearer token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        // An admin's chosen factory narrows what every page shows. The Factories page itself
        // always lists all of them, so the admin can still add, edit and switch.
        const factory = localStorage.getItem('active_factory');
        if (factory && window.location.pathname !== '/factories' && config.headers['X-Factory'] === undefined) {
            config.headers['X-Factory'] = factory;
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
                    const response = await axios.post(`${BASE_URL}/api/token/refresh/`, {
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
            } else {
                // No refresh token at all — session never started or was cleared
                localStorage.removeItem('access_token');
                if (window.location.pathname !== '/login') {
                    window.location.href = '/login';
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;

// API Endpoints Functions

// Auth
export const login = (data: any) => api.post('/api/token/', data);
export const register = (data: any) => api.post('/api/auth/register/', data);
export const getUsers = () => api.get('/api/auth/users/');
export const updateUser = (id: number, data: any) => api.patch(`/api/auth/users/${id}/`, data);
export const updateUserAutoApproveLimit = (id: number, limit: number) => api.patch(`/api/auth/users/${id}/`, { auto_approve_limit: limit });

// Company registration (public)
export const registerCompany = (data: {
    company_name: string;
    first_name: string;
    last_name?: string;
    email: string;
    password: string;
}) => api.post('/api/auth/company/register/', data);

// Subscription
export const getSubscriptionStatus = () => api.get('/api/auth/subscription/');
export const getSubscriptionPlans = () => api.get('/api/auth/subscription/plans/');
export const selectSubscriptionPlan = (plan: string) => api.post('/api/auth/subscription/select/', { plan });
export const completeOnboarding = () => api.post('/api/auth/subscription/complete-onboarding/');
export const downloadImportTemplate = () =>
    api.get('/api/auth/company/import-template/', { responseType: 'blob' });
export const importCompanyData = (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post('/api/auth/company/import-data/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
};

// Inventory
export const getItems = () => api.get('/api/inventory/items/');
export const createItem = (data: any) => api.post('/api/inventory/items/', data);
export const updateItem = (id: number, data: any) => api.patch(`/api/inventory/items/${id}/`, data);
// P2: Cases→batches planner
export const planBatches = (recipeId: number, units: number) =>
    api.get(`/api/production/recipes/${recipeId}/plan_batches/`, { params: { units } });
// P2: Inter-warehouse transfers
export const getTransfers = () => api.get('/api/inventory/transfers/');
export const createTransfer = (data: { item: number; source_warehouse: number; dest_warehouse: number; quantity: number; reference?: string }) =>
    api.post('/api/inventory/transfers/', data);
// P2: Cycle counts
export const getCycleCounts = () => api.get('/api/inventory/cycle-counts/');
export const createCycleCount = (data: { warehouse: number; note?: string }) =>
    api.post('/api/inventory/cycle-counts/', data);
export const addCycleCountLine = (id: number, data: { item: number; counted_quantity: number }) =>
    api.post(`/api/inventory/cycle-counts/${id}/add_line/`, data);
export const postCycleCount = (id: number) => api.post(`/api/inventory/cycle-counts/${id}/post_count/`);
// P1: Lot traceability
export const getLots = () => api.get('/api/inventory/batches/');
export const traceLotBack = (id: number) => api.get(`/api/inventory/batches/${id}/trace_back/`);
export const traceLotForward = (id: number) => api.get(`/api/inventory/batches/${id}/trace_forward/`);
// P0-A: Units of Measure
export const getUnits = () => api.get('/api/inventory/units/');
export const getUnitsNeedingReview = () => api.get('/api/inventory/units/needs_review/');
export const setItemUnits = (id: number, base_unit: number, purchase_unit: number) =>
    api.patch(`/api/inventory/items/${id}/`, { base_unit, purchase_unit });
export const getWarehouses = () => api.get('/api/inventory/warehouses/');
export const createWarehouse = (data: any) => api.post('/api/inventory/warehouses/', data);
export const getStock = () => api.get('/api/inventory/stock/');
export const adjustStock = (data: { item: number; warehouse: number; quantity: number }) =>
    api.post('/api/inventory/stock/adjust/', data);
export const getStockMovements = (itemId: number) => api.get('/api/inventory/movements/', { params: { item: itemId } });
export const transferStock = (data: { item: number; from_warehouse: number; to_warehouse: number; quantity: number }) =>
    api.post('/api/inventory/stock/transfer/', data);
export const deleteWarehouse = (id: number) => api.delete(`/api/inventory/warehouses/${id}/`);
export const transferDeleteWarehouse = (id: number, destinationId: number) =>
    api.post(`/api/inventory/warehouses/${id}/transfer_delete/`, { destination_warehouse: destinationId });
export const procureRequest = (id: number) => api.post(`/api/inventory/requests/${id}/procure/`);

// QuickBooks Onboarding
export const getAccountingMode = () => api.get('/api/indian-accounting/mode/');
export const setAccountingMode = (data: { mode: 'standard' | 'indian'; state_code?: string; gstin?: string; pan?: string }) =>
  api.post('/api/indian-accounting/mode/', data);
export const getIndianReport = (name: string, params: Record<string, string> = {}) =>
  api.get(`/api/indian-accounting/reports/${name}/`, { params });
export const getPostingEvents = () => api.get('/api/indian-accounting/posting-events/');
export const retryPostingEvent = (id: number) => api.post(`/api/indian-accounting/posting-events/${id}/retry/`);
export const updateIndianLedger = (id: number, data: { state_code?: string; gstin?: string }) =>
  api.patch(`/api/indian-accounting/ledgers/${id}/`, data);
export const getIndianTaxCodes = () => api.get('/api/indian-accounting/tax-codes/');
export const setBillTax = (data: { bill: number; tax_code: number; taxable_value: string; supplier_state: string; itc_eligible?: boolean }) =>
  api.post('/api/indian-accounting/bill-tax/', data);
export const allocateIndianPayment = (data: { payment: number; invoice: number; amount: string }) =>
  api.post('/api/indian-accounting/allocations/', data);
export const releaseIndianAllocation = (id: number, reason: string) =>
  api.post(`/api/indian-accounting/allocations/${id}/release/`, { reason });
export const getIndianAllocations = (params: Record<string, string> = {}) =>
  api.get('/api/indian-accounting/allocations/', { params });
export const getIndianSettings = () => api.get('/api/indian-accounting/settings/');
export const updateIndianSettings = (data: { cogs_on?: string; require_bill_gst?: boolean; costing_method?: string }) =>
  api.patch('/api/indian-accounting/settings/', data);
export const createIndianNote = (data: { against: number; taxable_value: string; voucher_date: string; reason: string }) =>
  api.post('/api/indian-accounting/notes/', data);
export const getIndianPeriods = () => api.get('/api/indian-accounting/periods/');
export const indianPeriodAction = (kind: 'period' | 'year', id: number, action: string, reason = '') =>
  api.post(`/api/indian-accounting/periods/${kind}/${id}/${action}/`, { reason });
export const getImportBatch = (kind: string) => api.get(`/api/indian-accounting/import/${kind}/`);
export const previewImport = (kind: string, file: File) => {
  const fd = new FormData();
  fd.append('file', file);
  return api.post(`/api/indian-accounting/import/${kind}/`, fd);
};
export const commitImport = (kind: string, id: number) => api.post(`/api/indian-accounting/import/${kind}/${id}/commit/`);
export const downloadIndianImportTemplate = (kind: string) =>
  api.get(`/api/indian-accounting/import/${kind}/`, { params: { template: 1 }, responseType: 'blob' });
export const getVoucherDetail = (id: number) => api.get(`/api/indian-accounting/vouchers/${id}/detail/`);
export const getIndianStock = () => api.get('/api/indian-accounting/stock/');
export const getIndianLedgers = () => api.get('/api/indian-accounting/ledgers/');
export const createIndianVoucher = (data: any) => api.post('/api/indian-accounting/vouchers/', data);
export const createIndianInvoice = (kind: 'sales' | 'purchase', data: any) =>
  api.post(`/api/indian-accounting/invoices/${kind}/`, data);
export const indianVoucherAction = (id: number, action: string, data: any = {}) =>
  api.post(`/api/indian-accounting/vouchers/${id}/${action}/`, data);

export const getOnboardingStatus = () => api.get('/api/inventory/onboarding/status/');
export const getItemsToClassify = () => api.get('/api/inventory/onboarding/items_to_classify/');
export const acknowledgeDisclaimer = () => api.post('/api/inventory/onboarding/acknowledge_disclaimer/');
export const classifyItems = (classifications: any[]) =>
    api.post('/api/inventory/onboarding/classify_items/', { classifications });
export const markOnboardingComplete = () => api.post('/api/inventory/onboarding/mark_onboarding_complete/');
// Sales → QuickBooks onboarding config
export const completeBomSetup = () => api.post('/api/inventory/onboarding/complete_bom_setup/');
export const getSalesQBConfig = () => api.get('/api/inventory/onboarding/sales_config/');
export const updateSalesQBConfig = (data: {
    customers_mapped?: boolean;
    sale_trigger?: 'shipment' | 'confirmation';
    default_doc_type?: 'invoice' | 'sales_receipt';
    price_disclaimer_acknowledged?: boolean;
}) => api.post('/api/inventory/onboarding/sales_config/', data);
export const confirmCustomerMapping = () => api.post('/api/inventory/onboarding/confirm_customer_mapping/');
export const completeSalesConfig = () => api.post('/api/inventory/onboarding/complete_sales_config/');
export const getProcurementQBConfig = () => api.get('/api/inventory/onboarding/procurement_config/');
export const updateProcurementQBConfig = (data: {
    vendors_mapped?: boolean;
    purchase_trigger?: 'goods_receipt' | 'po_creation';
    cost_source?: 'po_price' | 'invoice_price';
    payables_disclaimer_acknowledged?: boolean;
}) => api.post('/api/inventory/onboarding/procurement_config/', data);
export const confirmVendorMapping = () => api.post('/api/inventory/onboarding/confirm_vendor_mapping/');
export const getBOMs = () => api.get('/api/inventory/bom/');
export const createBOM = (data: { finished_good: number }) => api.post('/api/inventory/bom/', data);
export const addBOMLine = (bomId: number, data: { raw_material_id: number; quantity: number; unit: string }) =>
    api.post(`/api/inventory/bom/${bomId}/add_line/`, data);
export const removeBOMLine = (bomId: number, lineId: number) =>
    api.delete(`/api/inventory/bom/${bomId}/remove_line/`, { params: { line_id: lineId } });
export const explodeBOM = (bomId: number, params?: { quantity?: number }) =>
    api.get(`/api/inventory/bom/${bomId}/explode/`, { params });

// Production
export const getRecipes = () => api.get('/api/production/recipes/');
export const createRecipe = (data: { product: number }) => api.post('/api/production/recipes/', data);
export const updateRecipe = (id: number, data: any) => api.patch(`/api/production/recipes/${id}/`, data);
// Stock check for one run of a recipe, incl. intermediates to produce first.
export const getRecipeMaterialCheck = (id: number, quantity: number) =>
    api.get(`/api/production/recipes/${id}/material_check/`, { params: { quantity } });
export const deleteRecipe = (id: number) => api.delete(`/api/production/recipes/${id}/`);
export const addRecipeIngredient = (data: { recipe: number; item: number; quantity: number }) =>
    api.post('/api/production/recipe-ingredients/', data);
export const getProductionOrders = () => api.get('/api/production/production-orders/');
export const createProductionOrder = (data: any) => api.post('/api/production/production-orders/', data);
export const startProductionOrder = (id: number) =>
    api.post(`/api/production/production-orders/${id}/start_work/`);
export const completeProductionOrder = (id: number) =>
    api.post(`/api/production/production-orders/${id}/complete/`);
// Admin-only: auto-run every remaining operation to full quantity in sequence,
// then (optionally) report finished output to QA.
export const completeAllOperations = (id: number, data?: { report_output?: boolean }) =>
    api.post(`/api/production/production-orders/${id}/complete_all_operations/`, data || {});
export const updateProductionOrder = (id: number, data: any) =>
    api.patch(`/api/production/production-orders/${id}/`, data);
export const getProductionLines = () => api.get('/api/production/lines/');
export const createProductionLine = (data: { name: string; location?: string; capacity?: number }) =>
    api.post('/api/production/lines/', data);
export const getProjectionDashboard = () => api.get('/api/production/projection/');

// Production Plans (Make-to-Order Planning Bridge)
export const getProductionPlans = (params?: any) => api.get('/api/production/production-plans/', { params });
export const getProductionPlan = (id: number) => api.get(`/api/production/production-plans/${id}/`);
export const createProductionPlan = (data: any) => api.post('/api/production/production-plans/', data);
export const updateProductionPlan = (id: number, data: any) => api.patch(`/api/production/production-plans/${id}/`, data);
export const deleteProductionPlan = (id: number) => api.delete(`/api/production/production-plans/${id}/`);
export const convertProductionPlan = (id: number, data?: { warehouse?: number; line?: number; start_time?: string; end_time?: string }) =>
    api.post(`/api/production/production-plans/${id}/convert/`, data || {});
// Start an in-house Semi-Finished (intermediate) production run that this plan
// is short of, before producing the finished good. `item` is the SFG item id.
export const startSemiFinishedProduction = (id: number, data: { item: number; quantity?: number }) =>
    api.post(`/api/production/production-plans/${id}/start_semi_finished/`, data);
export const changeProductionPlanStatus = (id: number, status: string) =>
    api.post(`/api/production/production-plans/${id}/change_status/`, { status });
export const getProductionPlanMRP = (id: number, params?: { warehouse?: number }) =>
    api.get(`/api/production/production-plans/${id}/mrp/`, { params });


// Procurement
export const getVendors = () => api.get('/api/procurement/vendors/');
export const createVendor = (data: any) => api.post('/api/procurement/vendors/', data);
export const getPurchaseOrders = () => api.get('/api/procurement/purchase-orders/');
export const createPurchaseOrder = (data: any) => api.post('/api/procurement/purchase-orders/', data);
export const approvePurchaseOrder = (id: number) => api.patch(`/api/procurement/purchase-orders/${id}/`, { status: 'ordered' });
// Pay the order's vendor bill (admins). Posts Dr Accounts Payable / Cr Bank in Accounting.
export const payPurchaseOrderBill = (id: number, data: { amount?: string; method?: string; reference?: string; payment_date?: string }) =>
    api.post(`/api/procurement/purchase-orders/${id}/pay_bill/`, data);
export const updatePurchaseOrder = (id: number, data: any) => api.patch(`/api/procurement/purchase-orders/${id}/`, data);
// Places several orders as ONE action, so the server can group them into a
// single email per vendor. Per-order PATCHes cannot do that — each is blind to
// the rest of the selection.
export const bulkOrderPurchaseOrders = (ids: number[]) =>
    api.post('/api/procurement/purchase-orders/bulk_order/', { ids });

// Vendor emails (Mail Center). Drafts are generated server-side when a PO is
// raised; these endpoints edit and (eventually) send them.
export const getVendorEmails = (params?: { vendor?: number; status?: string; purchase_orders?: number }) =>
    api.get('/api/procurement/emails/', { params });
export const getVendorEmail = (id: number) => api.get(`/api/procurement/emails/${id}/`);
export const updateVendorEmail = (id: number, data: any) => api.patch(`/api/procurement/emails/${id}/`, data);
export const regenerateVendorEmail = (id: number) => api.post(`/api/procurement/emails/${id}/regenerate/`);
// Returns 501 until SMTP is configured — callers must surface that, not assume success.
export const sendVendorEmail = (id: number) => api.post(`/api/procurement/emails/${id}/send/`);
export const deleteVendorEmail = (id: number) => api.delete(`/api/procurement/emails/${id}/`);
// Pass ids to delete a selection, or all_drafts to clear every draft. Sent
// emails are always kept — the server refuses to delete them.
export const bulkDeleteVendorEmails = (payload: { ids?: number[]; all_drafts?: boolean }) =>
    api.post('/api/procurement/emails/bulk_delete/', payload);
export const getPurchaseOrderItems = () => api.get('/api/procurement/purchase-order-items/');
export const createPurchaseOrderItem = (data: any) => api.post('/api/procurement/purchase-order-items/', data);
export const getGoodsReceipts = () => api.get('/api/procurement/goods-receipts/');
export const requestPurchaseOrderApproval = (id: number) => api.post(`/api/procurement/purchase-orders/${id}/request_approval/`);
export const createGoodsReceipt = (data: any) => api.post('/api/procurement/goods-receipts/', data);
export const getVendorPrices = (params?: { vendor?: number; item?: number }) =>
    api.get('/api/procurement/vendor-prices/', { params });
export const createVendorPrice = (data: any) => api.post('/api/procurement/vendor-prices/', data);
export const updateVendorPrice = (id: number, data: any) => api.patch(`/api/procurement/vendor-prices/${id}/`, data);
export const deleteVendorPrice = (id: number) => api.delete(`/api/procurement/vendor-prices/${id}/`);

// Scheduled purchase orders (placed automatically on their date)
export const getScheduledOrders = (params?: { status?: string }) =>
    api.get('/api/procurement/scheduled-orders/', { params });
export const createScheduledOrder = (data: any) => api.post('/api/procurement/scheduled-orders/', data);
export const updateScheduledOrder = (id: number, data: any) =>
    api.patch(`/api/procurement/scheduled-orders/${id}/`, data);
export const cancelScheduledOrder = (id: number) => api.delete(`/api/procurement/scheduled-orders/${id}/`);
export const placeScheduledOrderNow = (id: number) =>
    api.post(`/api/procurement/scheduled-orders/${id}/place_now/`);

// Purchase Requisitions (Phase 3)
export const getPurchaseRequisitions = (params?: any) => api.get('/api/procurement/requisitions/', { params });
export const getPurchaseRequisition = (id: number) => api.get(`/api/procurement/requisitions/${id}/`);
export const createPurchaseRequisitionFromMRP = (data: any) => api.post('/api/procurement/requisitions/create_from_mrp/', data);
export const approvePurchaseRequisition = (id: number) => api.post(`/api/procurement/requisitions/${id}/approve/`);
export const convertRequisitionToPO = (id: number, data?: any) => api.post(`/api/procurement/requisitions/${id}/convert_to_po/`, data || {});

// Quality
export const getQualityChecks = () => api.get('/api/quality/quality-checks/');
export const createQualityCheck = (data: any) => api.post('/api/quality/quality-checks/', data);
export const approveQualityCheck = (id: number) => api.post(`/api/quality/quality-checks/${id}/approve/`);
// Release all pending incoming raw-material inspections to stock without inspecting.
export const waiveIncomingQc = (ids?: number[]) => api.post(`/api/quality/quality-checks/waive_incoming/`, ids ? { ids } : {});
export const rejectQualityCheck = (id: number) => api.post(`/api/quality/quality-checks/${id}/reject/`);

// Incoming Raw Material Quality Control (Phase 3 Quarantine Gate)
export const getIncomingQualityChecks = (params?: any) => api.get('/api/quality/incoming/', { params });
export const passIncomingQualityCheck = (id: number, data?: { quantity?: number; remarks?: string }) => api.post(`/api/quality/incoming/${id}/pass/`, data || {});
export const failIncomingQualityCheck = (id: number, data?: { remarks?: string }) => api.post(`/api/quality/incoming/${id}/fail/`, data || {});
export const holdIncomingQualityCheck = (id: number, data?: { remarks?: string }) => api.post(`/api/quality/incoming/${id}/hold/`, data || {});

// Sales & Shipments
export const getCustomers = () => api.get('/api/sales/customers/');
export const createCustomer = (data: any) => api.post('/api/sales/customers/', data);
// Finished-good selling prices (Sales, Finance and Admin can edit the price only)
export const getPriceList = () => api.get('/api/sales/price-list/');
export const updateSellingPrice = (itemId: number, selling_price: number) =>
    api.patch(`/api/sales/price-list/${itemId}/`, { selling_price });
// P0-B: Orders from email (inbound order inbox)
export const getInboundOrders = () => api.get('/api/sales/inbound-orders/');
export const confirmInboundOrder = (id: number) => api.post(`/api/sales/inbound-orders/${id}/confirm/`);
export const deleteInboundOrder = (id: number) => api.delete(`/api/sales/inbound-orders/${id}/`);
// Confirmed emails are the order's audit record — the server always keeps them.
export const bulkDeleteInboundOrders = (payload: { ids?: number[]; all_unconfirmed?: boolean }) =>
    api.post('/api/sales/inbound-orders/bulk_delete/', payload);

export const getSalesOrders = () => api.get('/api/sales/sales-orders/');
export const createSalesOrder = (data: any) => api.post('/api/sales/sales-orders/', data);
export const confirmSalesOrder = (id: number) => api.post(`/api/sales/sales-orders/${id}/confirm_order/`);
export const getSalesOrderItems = () => api.get('/api/sales/sales-order-items/');
export const createSalesOrderItem = (data: any) => api.post('/api/sales/sales-order-items/', data);
export const getSalesShipments = () => api.get('/api/sales/shipments/');
export const createSalesShipment = (data: any) => api.post('/api/sales/shipments/', data);
export const updateSalesShipment = (id: number, data: any) => api.patch(`/api/sales/shipments/${id}/`, data);
export const updateSalesShipmentStatus = (id: number, status: string) => api.patch(`/api/sales/shipments/${id}/`, { status });
export const getAvailableInventory = () => api.get('/api/sales/sales-orders/available_inventory/');
export const updateSalesOrderStatus = (id: number, status: string) => api.patch(`/api/sales/sales-orders/${id}/`, { status });
export const markOrderReadyForProduction = (id: number) => api.post(`/api/sales/sales-orders/${id}/mark_ready_for_production/`);
export const createSalesOrderProductionPlan = (orderId: number, data?: { item_id?: number; planned_quantity?: number; target_date?: string; notes?: string }) =>
    api.post(`/api/sales/sales-orders/${orderId}/create_production_plan/`, data || {});
export const fulfillOrder = (id: number) => api.post(`/api/sales/sales-orders/${id}/fulfill_order/`);

// Orders Inventory has sent to Production — feed for Production's Requests tab
export const getProductionRequests = () => api.get('/api/sales/sales-orders/production_requests/');
export const partialFulfillOrder = (id: number, items: { order_item_id: number; ship_qty: number }[]) =>
    api.post(`/api/sales/sales-orders/${id}/partial_fulfill/`, { items });

// Maintenance
export const getEquipment = () => api.get('/api/maintenance/equipment/');
export const createEquipment = (data: any) => api.post('/api/maintenance/equipment/', data);
export const getMaintenanceTasks = () => api.get('/api/maintenance/tasks/');
export const createMaintenanceTask = (data: any) => api.post('/api/maintenance/tasks/', data);
export const updateMaintenanceTask = (id: number, data: any) => api.patch(`/api/maintenance/tasks/${id}/`, data);
export const startMaintenanceTask = (id: number) => api.post(`/api/maintenance/tasks/${id}/start/`);
export const completeMaintenanceTask = (id: number) => api.post(`/api/maintenance/tasks/${id}/complete/`);
export const approveMaintenanceTask = (id: number, data?: any) => api.post(`/api/maintenance/tasks/${id}/approve/`, data);
export const rejectMaintenanceTask = (id: number, reason: string) => api.post(`/api/maintenance/tasks/${id}/reject/`, { rejection_reason: reason });
export const deleteMaintenanceTask = (id: number) => api.delete(`/api/maintenance/tasks/${id}/`);

// Workforce
export const getEmployees = (params?: any) => api.get('/api/workforce/employees/', { params });
export const getEmployee = (id: number) => api.get(`/api/workforce/employees/${id}/`);
export const createEmployee = (data: any) => api.post('/api/workforce/employees/', data);
export const updateEmployee = (id: number, data: any) => api.patch(`/api/workforce/employees/${id}/`, data);
export const deleteEmployee = (id: number) => api.delete(`/api/workforce/employees/${id}/`);
export const deactivateEmployee = (id: number, reason: string) => api.post(`/api/workforce/employees/${id}/deactivate/`, { reason });
export const assignEmployeeShift = (id: number, data: any) => api.post(`/api/workforce/employees/${id}/assign_shift/`, data);
export const clockIn = (id: number) => api.post(`/api/workforce/employees/${id}/clock_in/`);
export const clockOut = (id: number) => api.post(`/api/workforce/employees/${id}/clock_out/`);
export const getEmployeesByDept = () => api.get('/api/workforce/employees/by_department/');
export const getWorkforceAvailability = () => api.get('/api/workforce/employees/availability/');
export const getDepartments = () => api.get('/api/workforce/departments/');
export const createDepartment = (data: any) => api.post('/api/workforce/departments/', data);
export const updateDepartment = (id: number, data: any) => api.patch(`/api/workforce/departments/${id}/`, data);
export const deleteDepartment = (id: number) => api.delete(`/api/workforce/departments/${id}/`);
export const getJobRoles = (params?: any) => api.get('/api/workforce/job-roles/', { params });
export const createJobRole = (data: any) => api.post('/api/workforce/job-roles/', data);
export const updateJobRole = (id: number, data: any) => api.patch(`/api/workforce/job-roles/${id}/`, data);
export const getShifts = () => api.get('/api/workforce/shifts/');
export const createShift = (data: any) => api.post('/api/workforce/shifts/', data);
export const updateShift = (id: number, data: any) => api.patch(`/api/workforce/shifts/${id}/`, data);
export const getShiftAssignments = (params?: any) => api.get('/api/workforce/shift-assignments/', { params });
export const createShiftAssignment = (data: any) => api.post('/api/workforce/shift-assignments/', data);
export const getWeeklyRoster = (start_date: string) => api.get('/api/workforce/shift-assignments/weekly_roster/', { params: { start_date } });
export const getAttendance = (params?: any) => api.get('/api/workforce/attendance/', { params });
export const getTodayAttendance = () => api.get('/api/workforce/attendance/today/');
export const getAttendanceSummary = (month?: number, year?: number) => api.get('/api/workforce/attendance/summary/', { params: { month, year } });
export const correctAttendance = (id: number, data: any) => api.patch(`/api/workforce/attendance/${id}/correct/`, data);
export const createAttendance = (data: any) => api.post('/api/workforce/attendance/', data);
export const getLeaveTypes = () => api.get('/api/workforce/leave-types/');
export const createLeaveType = (data: any) => api.post('/api/workforce/leave-types/', data);
export const getLeaveBalances = (params?: any) => api.get('/api/workforce/leave-balances/', { params });
export const getLeaveRequests = (params?: any) => api.get('/api/workforce/leave-requests/', { params });
export const createLeaveRequest = (data: any) => api.post('/api/workforce/leave-requests/', data);
export const approveLeave = (id: number) => api.post(`/api/workforce/leave-requests/${id}/approve/`);
export const rejectLeave = (id: number, reason: string) => api.post(`/api/workforce/leave-requests/${id}/reject/`, { reason });
export const cancelLeave = (id: number) => api.post(`/api/workforce/leave-requests/${id}/cancel/`);
export const getLeaveCalendar = (month?: number, year?: number) => api.get('/api/workforce/leave-requests/calendar/', { params: { month, year } });
export const getSkills = () => api.get('/api/workforce/skills/');
export const createSkill = (data: any) => api.post('/api/workforce/skills/', data);
export const getEmployeeSkills = (params?: any) => api.get('/api/workforce/employee-skills/', { params });
export const addEmployeeSkill = (data: any) => api.post('/api/workforce/employee-skills/', data);
export const getExpiringSoonSkills = () => api.get('/api/workforce/employee-skills/expiring_soon/');
export const getTrainingPrograms = (params?: any) => api.get('/api/workforce/training/', { params });
export const createTrainingProgram = (data: any) => api.post('/api/workforce/training/', data);
export const updateTrainingProgram = (id: number, data: any) => api.patch(`/api/workforce/training/${id}/`, data);
export const enrollInTraining = (id: number, employee_ids: number[]) => api.post(`/api/workforce/training/${id}/enroll/`, { employee_ids });
export const markTrainingCompleted = (id: number, employee_ids: number[]) => api.post(`/api/workforce/training/${id}/mark_completed/`, { employee_ids });
export const getSafetyIncidents = (params?: any) => api.get('/api/workforce/safety-incidents/', { params });
export const createSafetyIncident = (data: any) => api.post('/api/workforce/safety-incidents/', data);
export const resolveSafetyIncident = (id: number, notes: string) => api.post(`/api/workforce/safety-incidents/${id}/resolve/`, { notes });
export const getPayrollRecords = (params?: any) => api.get('/api/workforce/payroll/', { params });
export const generatePayroll = (month: number, year: number) => api.post('/api/workforce/payroll/generate/', { month, year });
export const exportPayroll = (month: number, year: number) => api.get('/api/workforce/payroll/export/', { params: { month, year } });
export const getWorkforceNotifications = (params?: any) => api.get('/api/workforce/notifications/', { params });
export const markWorkforceNotifRead = (id: number) => api.post(`/api/workforce/notifications/${id}/mark_read/`);
export const broadcastNotification = (data: any) => api.post('/api/workforce/notifications/broadcast/', data);
export const getWorkforceDashboard = () => api.get('/api/workforce/dashboard/');
export const getMyProfile = () => api.get('/api/workforce/me/profile/');
export const getMyAttendance = (month?: number, year?: number) => api.get('/api/workforce/me/attendance/', { params: { month, year } });
export const selfClockAction = (action: 'clock_in' | 'clock_out') => api.post('/api/workforce/me/attendance/', { action });
export const getMyLeave = () => api.get('/api/workforce/me/leave/');
export const applyMyLeave = (data: any) => api.post('/api/workforce/me/leave/', data);
export const getMyShift = () => api.get('/api/workforce/me/shift/');
export const getMyNotifications = () => api.get('/api/workforce/me/notifications/');

// Logistics
export const getDrivers = () => api.get('/api/logistics/drivers/');
export const createDriver = (data: any) => api.post('/api/logistics/drivers/', data);
export const getVehicles = () => api.get('/api/logistics/vehicles/');
export const createVehicle = (data: any) => api.post('/api/logistics/vehicles/', data);
export const dispatchVehicle = (id: number) => api.post(`/api/logistics/vehicles/${id}/dispatch/`);
export const getRoutes = () => api.get('/api/logistics/routes/');
export const createRoute = (data: any) => api.post('/api/logistics/routes/', data);
export const updateRoute = (id: number, data: any) => api.patch(`/api/logistics/routes/${id}/`, data);
export const startRoute = (id: number) => api.post(`/api/logistics/routes/${id}/start/`);
export const getShipments = () => api.get('/api/logistics/shipments/');
export const createShipment = (data: any) => api.post('/api/logistics/shipments/', data);
export const updateShipmentStatus = (id: number, status: string) => api.post(`/api/logistics/shipments/${id}/update_status/`, { status });

// Core / Workflow
export const getInventoryRequests = () => api.get('/api/inventory/requests/');

// Finance
export const getBudgets = (params?: any) => api.get('/api/finance/budgets/', { params });
export const createBudget = (data: any) => api.post('/api/finance/budgets/', data);
export const updateBudget = (id: number, data: any) => api.put(`/api/finance/budgets/${id}/`, data);
export const getExpenseRequests = (params?: any) => api.get('/api/finance/expenses/', { params });
export const createExpenseRequest = (data: any) => api.post('/api/finance/expenses/', data);
export const approveExpenseRequest = (id: number, data: any) => api.post(`/api/finance/expenses/${id}/approve/`, data);
export const getFinancePayrollRecords = (params?: any) => api.get('/api/finance/payroll/', { params });
export const processPayroll = (id: number) => api.post(`/api/finance/payroll/${id}/process_payroll/`);
export const markPayrollPaid = (id: number) => api.post(`/api/finance/payroll/${id}/mark_paid/`);
export const getFinancialSummary = () => api.get('/api/finance/summaries/');
export const getFinanceDashboard = () => api.get('/api/finance/summaries/dashboard/');
export const getOperationalCosts = () => api.get('/api/finance/operational-costs/');

// QuickBooks Sandbox Integration
export const getQuickBooksStatus = () => api.get('/api/quickbooks/status/');
export const connectQuickBooks = (returnPath?: '/settings' | '/onboarding' | '/accounting') =>
    api.get('/api/quickbooks/connect/', { params: returnPath ? { return_path: returnPath } : undefined });
export const disconnectQuickBooks = () => api.post('/api/quickbooks/disconnect/');
export const syncQuickBooks = (sync_type: 'all' | 'company' | 'customers' | 'vendors' | 'items' | 'sales' | 'estimates' | 'invoices' | 'payments' | 'procurement' | 'purchase_orders' | 'bills' = 'all', background = false) =>
    api.post('/api/quickbooks/sync/', background ? { sync_type, background: true } : { sync_type });
// Level 1 push: mirror ERP records into QuickBooks. Runs in the background on the
// server (returns 202 with the sync run); progress shows in the sync history.
// Pass entity types (e.g. ['customer']) to send only those; omit to send everything.
export type QuickBooksPushType = 'customer' | 'vendor' | 'item' | 'sales_order' | 'purchase_order' | 'invoice' | 'bill' | 'payment' | 'bill_payment' | 'journal_entry';
export const pushAllToQuickBooks = (entityTypes?: QuickBooksPushType[]) =>
    api.post('/api/quickbooks/push-all/', entityTypes ? { entity_types: entityTypes } : {});
// Accounting > QuickBooks tab (QuickBooks is the main set of books)
export const getQuickBooksOverview = () => api.get('/api/quickbooks/overview/');
export const getQuickBooksAccounts = () => api.get('/api/quickbooks/accounts/');
export const getQuickBooksAccountMappings = () => api.get('/api/quickbooks/account-mappings/');
export const setQuickBooksAccountMapping = (data: {
    account: number; quickbooks_account_id: string; quickbooks_account_name?: string; quickbooks_account_type?: string;
}) => api.post('/api/quickbooks/account-mappings/', data);
export const autoMapQuickBooksAccounts = () => api.post('/api/quickbooks/account-mappings/auto/');
export const retryQuickBooksErrors = () => api.post('/api/quickbooks/retry-errors/');
export const pushToQuickBooks = (entity_type: string, id: number) =>
    api.post('/api/quickbooks/push/', { entity_type, id });

// Invoices & Payments (Accounts Receivable)
export const getInvoices = () => api.get('/api/sales/invoices/');
export const generateInvoice = (salesOrderId: number, due_date?: string) =>
    api.post(`/api/sales/sales-orders/${salesOrderId}/generate_invoice/`, due_date ? { due_date } : {});
export const recordInvoicePayment = (
    invoiceId: number,
    payload: { amount: number; method?: string; reference?: string; payment_date?: string }
) => api.post(`/api/sales/invoices/${invoiceId}/record_payment/`, payload);
export const getCustomerPayments = () => api.get('/api/sales/payments/');

// Vendor Bills (Accounts Payable)
export const getBills = () => api.get('/api/procurement/bills/');
export const createBillFromPO = (payload: {
    purchase_order: number; bill_number?: string; bill_date?: string; due_date?: string;
}) => api.post('/api/procurement/bills/from_purchase_order/', payload);

// Core
// `module` scopes notifications to the page in view (comma-separated for pages
// that span more than one). Omit it to fetch everything the role can see.
export const getNotifications = (module?: string) =>
    api.get('/api/core/notifications/', { params: module ? { module } : {} });
export const markNotificationRead = (id: number) => api.post(`/api/core/notifications/${id}/mark_as_read/`);
export const markAllNotificationsRead = (module?: string) =>
    api.post('/api/core/notifications/mark_all_read/', null, { params: module ? { module } : {} });
export const getNotificationCounts = () => api.get('/api/core/notifications/unread_count/');

// Marketing site demo request form (public, unauthenticated)
export const sendContactRequest = (data: {
    fullName: string; company?: string; workEmail: string; phone?: string;
    whereToday?: string; focusArea?: string;
}) => api.post('/api/core/contact/', data);

// AI Assistant
export const sendAIChat = (message: string, history: {role: string; content: string}[] = [], imageBase64?: string, agent?: string) =>
    api.post('/api/ai/chat/', { message, history, ...(imageBase64 ? { image: imageBase64 } : {}), ...(agent ? { agent } : {}) });
export const getAIInsights = () => api.get('/api/ai/insights/');
export const quickProcure = (payload: { vendor_name: string; item: string; unit_price: number; quantity: number; lead_time_days?: number }) =>
    api.post('/api/ai/quick-procure/', payload);
export const getAIAgents = () => api.get('/api/ai/agents/');
export const getDigitalTwin = () => api.get('/api/ai/digital-twin/');

// ==========================================
// Phase 1 — Accounting Foundation Endpoints
// ==========================================
export const getAccountingSummary = () => api.get('/api/accounting/summary/');
export const getERPContext = () => api.get('/api/accounting/erp-context/');

// Fiscal Years
export const getFiscalYears = (params?: any) => api.get('/api/accounting/fiscal-years/', { params });
export const createFiscalYear = (data: { name: string; start_date: string; end_date: string }) =>
    api.post('/api/accounting/fiscal-years/', data);
export const updateFiscalYear = (id: number, data: any) =>
    api.patch(`/api/accounting/fiscal-years/${id}/`, data);
export const generateFiscalYearPeriods = (id: number) =>
    api.post(`/api/accounting/fiscal-years/${id}/generate_periods/`);
export const closeFiscalYear = (id: number, data?: { generate_closing_entry?: boolean }) =>
    api.post(`/api/accounting/fiscal-years/${id}/close_year/`, data);
export const reopenFiscalYear = (id: number, data: { reason: string }) =>
    api.post(`/api/accounting/fiscal-years/${id}/reopen_year/`, data);
export const startNextFiscalYear = () => api.post('/api/accounting/fiscal-years/start_next_year/');

// Accounting Periods
export const getAccountingPeriods = (params?: { fiscal_year?: number; status?: string; search?: string }) =>
    api.get('/api/accounting/periods/', { params });
export const lockAccountingPeriod = (id: number, data?: { reason?: string }) =>
    api.post(`/api/accounting/periods/${id}/lock/`, data);
export const unlockAccountingPeriod = (id: number, data?: { reason?: string }) =>
    api.post(`/api/accounting/periods/${id}/unlock/`, data);
export const closeAccountingPeriod = (id: number, data?: { force?: boolean; reason?: string }) =>
    api.post(`/api/accounting/periods/${id}/close/`, data);
export const reopenAccountingPeriod = (id: number, data: { reason: string }) =>
    api.post(`/api/accounting/periods/${id}/reopen/`, data);
export const getPeriodClosingChecks = (id: number) =>
    api.get(`/api/accounting/periods/${id}/closing-checks/`);
export const getPeriodTrialBalance = (id: number, params?: { search?: string; category?: string }) =>
    api.get(`/api/accounting/periods/${id}/trial-balance/`, { params });
export const getPeriodAdjustments = (id: number) =>
    api.get(`/api/accounting/periods/${id}/adjustments/`);
export const getPeriodAuditTrail = (id: number) =>
    api.get(`/api/accounting/periods/${id}/audit-trail/`);
export const getGeneralTrialBalance = (params?: { accounting_period?: number; fiscal_year?: number; as_of_date?: string; search?: string; category?: string }) =>
    api.get('/api/accounting/general-ledger/trial-balance/', { params });

export interface PeriodClosingCheckItem {
  id: string;
  name: string;
  category: string;
  status: 'pass' | 'warning' | 'blocker';
  message: string;
  details: string;
  count: number;
}

export interface PeriodClosingChecksResponse {
  period_id: number;
  period_name: string;
  can_close: boolean;
  has_blockers: boolean;
  has_warnings: boolean;
  blocker_count: number;
  warning_count: number;
  pass_count: number;
  checks: PeriodClosingCheckItem[];
}

export interface TrialBalanceAccountItem {
  account_id: number;
  code: string;
  name: string;
  category: string;
  normal_balance: string;
  opening_balance: string;
  opening_side: string;
  period_debit: string;
  period_credit: string;
  closing_debit: string;
  closing_credit: string;
  closing_balance: string;
  closing_side: string;
  transaction_count: number;
}

export interface TrialBalanceResponse {
  period: {
    id: number;
    name: string;
    start_date: string;
    end_date: string;
    status: string;
  } | null;
  totals: {
    total_accounts: number;
    total_opening_debit: string;
    total_opening_credit: string;
    total_period_debit: string;
    total_period_credit: string;
    total_closing_debit: string;
    total_closing_credit: string;
    is_balanced: boolean;
    difference: string;
  };
  accounts: TrialBalanceAccountItem[];
}

export interface PeriodAuditLogItem {
  id: number;
  accounting_period: number;
  period_name: string;
  period_number: number;
  action: string;
  performed_by: number | null;
  performed_by_email: string | null;
  timestamp: string;
  reason: string;
  details: Record<string, any>;
  ip_address: string | null;
}

// Account Types
export const getAccountTypes = () => api.get('/api/accounting/account-types/');
export const seedSystemAccountTypes = () => api.post('/api/accounting/account-types/seed_system_types/');

// Chart of Accounts
export const getAccounts = (params?: { account_type?: number; account_type__category?: string; is_active?: boolean; search?: string }) =>
    api.get('/api/accounting/accounts/', { params });
export const getAccountTree = () => api.get('/api/accounting/accounts/tree/');
export const createAccount = (data: {
    code: string;
    name: string;
    account_type: number;
    parent?: number | null;
    description?: string;
    currency?: string;
    is_active?: boolean;
}) => api.post('/api/accounting/accounts/', data);
export const updateAccount = (id: number, data: any) =>
    api.patch(`/api/accounting/accounts/${id}/`, data);
export const deleteAccount = (id: number) =>
    api.delete(`/api/accounting/accounts/${id}/`);
export const seedStandardCOA = () =>
    api.post('/api/accounting/accounts/seed_standard_coa/');

// Accounting Settings
export const getAccountingSettings = () => api.get('/api/accounting/settings/current/');
export const updateAccountingSettings = (data: any) => api.post('/api/accounting/settings/current/', data);

// GL Auto-Posting (operational events -> General Ledger)
export const getAutoPostingLogs = (params?: { status?: string; event?: string }) =>
    api.get('/api/accounting/auto-posting/', { params });
export const retryAutoPosting = (id: number) => api.post(`/api/accounting/auto-posting/${id}/retry/`);
export const retryFailedAutoPostings = () => api.post('/api/accounting/auto-posting/retry_failed/');

// ==========================================
// Blueprint #8 & #20 — Journal Entries Enhancements
// ==========================================
export interface JournalEntryLineItem {
    id?: number;
    account: number;
    account_code?: string;
    account_name?: string;
    account_category?: string;
    line_number: number;
    debit: string;
    credit: string;
    description?: string;
    created_at?: string;
}

export interface JournalEntryAttachmentItem {
    id: number;
    journal_entry: number;
    file: string;
    file_url?: string;
    filename: string;
    file_size: number;
    file_type?: string;
    description?: string;
    uploaded_by?: number;
    uploaded_by_name?: string;
    uploaded_at: string;
}

export interface JournalEntryAuditLogItem {
    id: number;
    journal_entry: number;
    action: string;
    performed_by?: number;
    performed_by_name?: string;
    timestamp: string;
    details: Record<string, any>;
    ip_address?: string;
}

export interface JournalEntryItem {
    id: number;
    entry_number: string;
    entry_type: "manual" | "adjusting" | "reclassifying" | "closing" | "opening" | "reversal" | "system";
    transaction_date: string;
    accounting_period?: number | null;
    accounting_period_name?: string | null;
    reference: string;
    description: string;
    explanation?: string;
    source_module: string;
    source_id?: number | null;
    status: "draft" | "submitted" | "approved" | "rejected" | "posted" | "reversed";
    posted_at?: string | null;
    posted_by?: number | null;
    posted_by_name?: string | null;
    submitted_at?: string | null;
    submitted_by?: number | null;
    submitted_by_name?: string | null;
    approved_at?: string | null;
    approved_by?: number | null;
    approved_by_name?: string | null;
    rejected_at?: string | null;
    rejected_by?: number | null;
    rejected_by_name?: string | null;
    rejection_reason?: string;
    reversed_at?: string | null;
    reversed_by?: number | null;
    reversed_by_name?: string | null;
    reversal_reason?: string;
    reversal_of?: number | null;
    reversal_of_entry_number?: string | null;
    created_by?: number | null;
    created_by_name?: string | null;
    total_debit: string;
    total_credit: string;
    is_balanced: boolean;
    lines: JournalEntryLineItem[];
    attachments?: JournalEntryAttachmentItem[];
    audit_logs?: JournalEntryAuditLogItem[];
    created_at: string;
    updated_at: string;
}

export const getJournalEntries = (params?: {
    status?: string;
    entry_type?: string;
    source_module?: string;
    accounting_period?: number;
    search?: string;
    start_date?: string;
    end_date?: string;
}) => api.get<JournalEntryItem[]>('/api/accounting/journal-entries/', { params });

export const getJournalEntry = (id: number) => api.get<JournalEntryItem>(`/api/accounting/journal-entries/${id}/`);

export const createJournalEntry = (data: {
    entry_type?: string;
    transaction_date: string;
    reference?: string;
    description?: string;
    explanation?: string;
    accounting_period?: number;
    lines: Array<{
        account: number;
        debit: string | number;
        credit: string | number;
        description?: string;
    }>;
}) => api.post<JournalEntryItem>('/api/accounting/journal-entries/', data);

export const updateJournalEntry = (id: number, data: any) =>
    api.patch<JournalEntryItem>(`/api/accounting/journal-entries/${id}/`, data);

export const deleteJournalEntry = (id: number) =>
    api.delete(`/api/accounting/journal-entries/${id}/`);

export const submitJournalEntry = (id: number) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/submit/`);

export const approveJournalEntry = (id: number) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/approve/`);

export const rejectJournalEntry = (id: number, data: { reason: string }) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/reject/`, data);

export const revertJournalEntryToDraft = (id: number) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/revert-draft/`);

export const postJournalEntry = (id: number) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/post/`);

export const reverseJournalEntry = (id: number, data?: { reason?: string; transaction_date?: string }) =>
    api.post<JournalEntryItem>(`/api/accounting/journal-entries/${id}/reverse/`, data);

export const validateJournalEntryBalance = (id: number) =>
    api.get(`/api/accounting/journal-entries/${id}/validate-balance/`);

export const uploadJournalAttachment = (id: number, formData: FormData) =>
    api.post<JournalEntryAttachmentItem>(`/api/accounting/journal-entries/${id}/upload-attachment/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });

export const deleteJournalAttachment = (id: number, attachmentId: number) =>
    api.delete(`/api/accounting/journal-entries/${id}/attachments/${attachmentId}/`);

export const getJournalAuditTrail = (id: number) =>
    api.get<JournalEntryAuditLogItem[]>(`/api/accounting/journal-entries/${id}/audit-trail/`);

// ==========================================
// Blueprint #9 — General Ledger
// ==========================================
export const getGeneralLedgerSummary = (params?: {
    fiscal_year?: number | string;
    accounting_period?: number | string;
    start_date?: string;
    end_date?: string;
    category?: string;
    search?: string;
}) => api.get('/api/accounting/general-ledger/summary/', { params });

export const getAccountLedger = (accountId: number | string, params?: {
    fiscal_year?: number | string;
    accounting_period?: number | string;
    start_date?: string;
    end_date?: string;
    status?: string;
    search?: string;
}) => api.get(`/api/accounting/general-ledger/${accountId}/ledger/`, { params });

// ==========================================
// Blueprint #10 — Accounts Receivable
// ==========================================
export const getARSummary = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/receivables/summary/', { params });

export const getARAgingReport = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/receivables/aging/', { params });

export const getARInvoices = (params?: {
    customer_id?: number | string;
    status?: string;
    search?: string;
    as_of_date?: string;
}) => api.get('/api/accounting/receivables/invoices/', { params });

export const postInvoiceToAR = (invoice_id: number | string) =>
    api.post('/api/accounting/receivables/post-invoice/', { invoice_id });

export const recordARPayment = (data: {
    customer_id: number | string;
    amount: number | string;
    payment_date?: string;
    method?: string;
    reference?: string;
    bank_account_id?: number | string;
    invoice_id?: number | string;
    allocations?: Array<{ invoice_id: number | string; amount: number | string }>;
}) => api.post('/api/accounting/receivables/record-payment/', data);

export const getCustomerARStatement = (
    customerId: number | string,
    params?: { start_date?: string; end_date?: string }
) => api.get(`/api/accounting/receivables/customer/${customerId}/statement/`, { params });

// ==========================================
// Blueprint #11 — Accounts Payable
// ==========================================
export const getAPSummary = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/payables/summary/', { params });

export const getAPAgingReport = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/payables/aging/', { params });

export const getAPBills = (params?: {
    vendor_id?: number | string;
    status?: string;
    search?: string;
    as_of_date?: string;
}) => api.get('/api/accounting/payables/bills/', { params });

export const postBillToAP = (data: { bill_id: number | string; expense_account_id?: number | string }) =>
    api.post('/api/accounting/payables/post-bill/', data);

export const recordAPPayment = (data: {
    vendor_id: number | string;
    amount: number | string;
    payment_date?: string;
    method?: string;
    reference?: string;
    bank_account_id?: number | string;
    bill_id?: number | string;
    allocations?: Array<{ bill_id: number | string; amount: number | string }>;
}) => api.post('/api/accounting/payables/record-payment/', data);

export const getVendorAPStatement = (
    vendorId: number | string,
    params?: { start_date?: string; end_date?: string }
) => api.get(`/api/accounting/payables/vendor/${vendorId}/statement/`, { params });

// ==========================================
// Blueprint #12 — Sales-to-Accounting
// ==========================================
export const getSalesAccountingSummary = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/sales/summary/', { params });

export const getSalesAccountingInvoices = (params?: {
    search?: string;
    status?: string;
    posted?: string;
}) => api.get('/api/accounting/sales/invoices/', { params });

export const getSalesAccountingPreview = (
    invoiceId: number | string,
    data?: {
        revenue_account_id?: number | string;
        tax_account_id?: number | string;
        tax_amount?: number | string;
    }
) => api.post(`/api/accounting/sales/${invoiceId}/preview/`, data || {});

export const postSalesInvoiceToAccounting = (
    invoiceId: number | string,
    data?: {
        revenue_account_id?: number | string;
        tax_account_id?: number | string;
        tax_amount?: number | string;
    }
) => api.post(`/api/accounting/sales/${invoiceId}/post/`, data || {});

export const reverseSalesInvoiceAccounting = (
    invoiceId: number | string,
    data?: { reason?: string }
) => api.post(`/api/accounting/sales/${invoiceId}/reverse/`, data || {});

// ==========================================
// Blueprint #13 — Purchase-to-Accounting
// ==========================================
export const getPurchaseAccountingSummary = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/purchases/summary/', { params });

export const getPurchaseAccountingBills = (params?: {
    search?: string;
    status?: string;
    posted?: string;
}) => api.get('/api/accounting/purchases/bills/', { params });

export const getPurchaseAccountingPreview = (
    billId: number | string,
    data?: {
        expense_account_id?: number | string;
        tax_account_id?: number | string;
        tax_amount?: number | string;
    }
) => api.post(`/api/accounting/purchases/${billId}/preview/`, data || {});

export const postPurchaseBillToAccounting = (
    billId: number | string,
    data?: {
        expense_account_id?: number | string;
        tax_account_id?: number | string;
        tax_amount?: number | string;
    }
) => api.post(`/api/accounting/purchases/${billId}/post/`, data || {});

export const reversePurchaseBillAccounting = (
    billId: number | string,
    data?: { reason?: string }
) => api.post(`/api/accounting/purchases/${billId}/reverse/`, data || {});

// ==========================================
// Blueprint #14 — Inventory-to-Accounting
// ==========================================
export const getInventoryAccountingSummary = (params?: { as_of_date?: string }) =>
    api.get('/api/accounting/inventory/summary/', { params });

export const getInventoryAccountingMovements = (params?: {
    search?: string;
    movement_type?: string;
    status?: string;
}) => api.get('/api/accounting/inventory/movements/', { params });

export const getInventoryAccountingPreview = (
    movementId: number | string,
    data?: {
        inventory_account_id?: number | string;
        offset_account_id?: number | string;
        unit_cost_override?: number | string;
    }
) => api.post(`/api/accounting/inventory/${movementId}/preview/`, data || {});

export const postInventoryMovementToAccounting = (
    movementId: number | string,
    data?: {
        inventory_account_id?: number | string;
        offset_account_id?: number | string;
        unit_cost_override?: number | string;
        transaction_date?: string;
    }
) => api.post(`/api/accounting/inventory/${movementId}/post/`, data || {});

export const reverseInventoryMovementAccounting = (
    movementId: number | string,
    data?: { reason?: string }
) => api.post(`/api/accounting/inventory/${movementId}/reverse/`, data || {});

export const postInventoryRevaluation = (data: {
    item_id: number | string;
    warehouse_id?: number | string;
    new_unit_cost: number | string;
    reason?: string;
    transaction_date?: string;
}) => api.post('/api/accounting/inventory/revalue/', data);

export const getInventoryAccountingSettings = () =>
    api.get('/api/accounting/inventory/settings/');

// ==========================================
// Blueprint #15 — Manufacturing-to-Accounting
// ==========================================
export const getManufacturingAccountingSummary = () =>
    api.get('/api/accounting/manufacturing/summary/');

export const getManufacturingAccountingOrders = (params?: {
    status?: string;
    accounting_status?: string;
    search?: string;
    page?: number;
    page_size?: number;
}) => api.get('/api/accounting/manufacturing/orders/', { params });

export const getManufacturingAccountingDetail = (orderId: number | string) =>
    api.get(`/api/accounting/manufacturing/${orderId}/detail/`);

export const getManufacturingAccountingPreview = (
    orderId: number | string,
    data?: {
        completed_quantity?: number | string;
        scrap_quantity?: number | string;
        labor_cost?: number | string;
        overhead_cost?: number | string;
    }
) => api.post(`/api/accounting/manufacturing/${orderId}/preview/`, data || {});

export const postManufacturingAccounting = (
    orderId: number | string,
    data?: {
        notes?: string;
        completed_quantity?: number | string;
        scrap_quantity?: number | string;
        labor_cost?: number | string;
        overhead_cost?: number | string;
        accounting_date?: string;
    }
) => api.post(`/api/accounting/manufacturing/${orderId}/post/`, data || {});

export const reverseManufacturingAccounting = (
    orderId: number | string,
    data?: { reason?: string }
) => api.post(`/api/accounting/manufacturing/${orderId}/reverse/`, data || {});

export const postManufacturingVariance = (
    orderId: number | string,
    data: {
        variance_amount: number | string;
        reason?: string;
    }
) => api.post(`/api/accounting/manufacturing/${orderId}/variance/`, data);

export const getManufacturingAccountingSettings = () =>
    api.get('/api/accounting/manufacturing/settings/');

// ==========================================
// Blueprint #16 — Expenses-to-Accounting
// ==========================================
export const getExpensesSummary = () =>
    api.get('/api/accounting/expenses/summary/');

export const getExpenses = (params?: {
    expense_type?: string;
    approval_status?: string;
    accounting_status?: string;
    payment_source?: string;
    category?: number | string;
    search?: string;
    ordering?: string;
}) => api.get('/api/accounting/expenses/', { params });

export const getExpenseDetail = (id: number | string) =>
    api.get(`/api/accounting/expenses/${id}/`);

export const createExpense = (data: FormData | any) =>
    api.post('/api/accounting/expenses/', data);

export const updateExpense = (id: number | string, data: any) =>
    api.put(`/api/accounting/expenses/${id}/`, data);

export const submitExpense = (id: number | string) =>
    api.post(`/api/accounting/expenses/${id}/submit/`);

export const approveExpense = (id: number | string, data?: { notes?: string }) =>
    api.post(`/api/accounting/expenses/${id}/approve/`, data || {});

export const rejectExpense = (id: number | string, data?: { reason?: string }) =>
    api.post(`/api/accounting/expenses/${id}/reject/`, data || {});

export const cancelExpense = (id: number | string) =>
    api.post(`/api/accounting/expenses/${id}/cancel/`);

export const uploadExpenseReceipt = (id: number | string, formData: FormData) =>
    api.post(`/api/accounting/expenses/${id}/receipt/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });

export const getExpenseAccountingPreview = (
    id: number | string,
    data?: {
        expense_account_id?: number | string;
        tax_account_id?: number | string;
        payment_account_id?: number | string;
        payment_source?: string;
        amount_before_tax?: number | string;
        tax_amount?: number | string;
    }
) => api.post(`/api/accounting/expenses/${id}/preview/`, data || {});

export const postExpenseAccounting = (
    id: number | string,
    data?: {
        transaction_date?: string;
        expense_account_id?: number | string;
        tax_account_id?: number | string;
        payment_account_id?: number | string;
        notes?: string;
    }
) => api.post(`/api/accounting/expenses/${id}/post/`, data || {});

export const reverseExpenseAccounting = (
    id: number | string,
    data?: { reason?: string; reversal_date?: string }
) => api.post(`/api/accounting/expenses/${id}/reverse/`, data || {});

export const getExpenseCategories = () =>
    api.get('/api/accounting/expense-categories/');

export const createExpenseCategory = (data: {
    code: string;
    name: string;
    description?: string;
    expense_account_id?: number | string;
}) => api.post('/api/accounting/expense-categories/', data);

export const seedDefaultExpenseCategories = () =>
    api.post('/api/accounting/expense-categories/seed-defaults/');

// ==========================================
// Blueprint #17 — Cash & Bank
// ==========================================
export const getBankingSummary = () =>
    api.get('/api/accounting/banking/summary/');

export const getBankAccounts = (params?: {
    account_type?: string;
    currency?: string;
    is_active?: boolean;
    search?: string;
    ordering?: string;
}) => api.get('/api/accounting/bank-accounts/', { params });

export const getBankAccountDetail = (id: number | string) =>
    api.get(`/api/accounting/bank-accounts/${id}/`);

export const createBankAccount = (data: {
    account_name: string;
    bank_name: string;
    account_number: string;
    routing_number?: string;
    swift_bic?: string;
    account_type: string;
    currency?: string;
    gl_account: number | string;
    description?: string;
}) => api.post('/api/accounting/bank-accounts/', data);

export const updateBankAccount = (id: number | string, data: any) =>
    api.patch(`/api/accounting/bank-accounts/${id}/`, data);

export const toggleBankAccountActive = (id: number | string) =>
    api.post(`/api/accounting/bank-accounts/${id}/toggle-active/`);

export const setBankAccountOpeningBalance = (
    id: number | string,
    data: {
        amount: number | string;
        date: string;
        equity_account?: number | string;
        notes?: string;
    }
) => api.post(`/api/accounting/bank-accounts/${id}/opening-balance/`, data);

export const importBankStatement = (id: number | string, formData: FormData) =>
    api.post(`/api/accounting/bank-accounts/${id}/import-statement/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });

export const getBankAccountTransactions = (id: number | string, params?: {
    reconciliation_status?: string;
    transaction_type?: string;
    direction?: string;
    start_date?: string;
    end_date?: string;
    search?: string;
}) => api.get(`/api/accounting/bank-accounts/${id}/transactions/`, { params });

export const getBankAccountUnreconciledQueue = (id: number | string, params?: {
    start_date?: string;
    end_date?: string;
    search?: string;
}) => api.get(`/api/accounting/bank-accounts/${id}/unreconciled-queue/`, { params });

export const getBankTransactions = (params?: {
    bank_account?: number | string;
    direction?: string;
    transaction_type?: string;
    source?: string;
    matching_status?: string;
    reconciliation_status?: string;
    search?: string;
    ordering?: string;
}) => api.get('/api/accounting/bank-transactions/', { params });

export const recordBankDeposit = (data: {
    bank_account: number | string;
    amount: number | string;
    date: string;
    offset_account: number | string;
    description?: string;
    reference?: string;
    counterparty?: string;
}) => api.post('/api/accounting/bank-transactions/deposit/', data);

export const recordBankWithdrawal = (data: {
    bank_account: number | string;
    amount: number | string;
    date: string;
    offset_account: number | string;
    description?: string;
    reference?: string;
    counterparty?: string;
    transaction_type?: string;
}) => api.post('/api/accounting/bank-transactions/withdrawal/', data);

export const recordBankTransfer = (data: {
    from_account: number | string;
    to_account: number | string;
    amount: number | string;
    date: string;
    description?: string;
    reference?: string;
}) => api.post('/api/accounting/bank-transactions/transfer/', data);

export const getBankReconciliations = (params?: {
    bank_account?: number | string;
    status?: string;
    search?: string;
}) => api.get('/api/accounting/bank-reconciliations/', { params });

export const getBankReconciliationDetail = (id: number | string) =>
    api.get(`/api/accounting/bank-reconciliations/${id}/`);

export const reconcileBankAccount = (data: {
    bank_account: number | string;
    statement_date: string;
    statement_balance: number | string;
    transaction_ids?: number[];
    journal_line_ids?: number[];
    notes?: string;
}) => api.post('/api/accounting/bank-reconciliations/reconcile/', data);

export const reopenBankReconciliation = (id: number | string, data?: { reason?: string }) =>
    api.post(`/api/accounting/bank-reconciliations/${id}/reopen/`, data || {});

export const getReconciliationClearedItems = (id: number | string) =>
    api.get(`/api/accounting/bank-reconciliations/${id}/cleared-items/`);

// ==========================================
// Blueprint #18 — Payments & Allocations
// ==========================================

export interface PaymentAllocationItem {
  id: number;
  company: number;
  payment: number;
  allocation_number: string;
  allocation_date: string;
  allocated_amount: string;
  invoice: number | null;
  invoice_number?: string | null;
  bill: number | null;
  bill_number?: string | null;
  status: "active" | "reversed";
  notes: string;
  created_by_name?: string | null;
  created_at: string;
  reversed_at?: string | null;
}

export interface PaymentItem {
  id: number;
  company: number;
  payment_number: string;
  payment_type: "customer_receipt" | "vendor_payment";
  payment_date: string;
  amount: string;
  currency: string;
  customer: number | null;
  customer_name?: string | null;
  vendor: number | null;
  vendor_name?: string | null;
  payment_source_type: "bank" | "cash";
  bank_account: number | null;
  bank_account_name?: string | null;
  cash_account: number | null;
  cash_account_name?: string | null;
  payment_method: string;
  reference: string;
  external_reference: string;
  notes: string;
  status: "draft" | "posted" | "cancelled" | "reversed";
  allocation_status: "unallocated" | "partially_allocated" | "fully_allocated";
  allocated_amount: string;
  unallocated_amount: string;
  journal_entry: number | null;
  journal_entry_number?: string | null;
  bank_transaction: number | null;
  reversal_journal_entry: number | null;
  reversal_journal_entry_number?: string | null;
  created_by_name?: string | null;
  approved_by_name?: string | null;
  posted_at?: string | null;
  created_at: string;
  updated_at: string;
  allocations: PaymentAllocationItem[];
}

export interface PaymentsSummary {
  total_payments_count: number;
  draft_count: number;
  posted_count: number;
  reversed_count: number;
  unallocated_count: number;
  partially_allocated_count: number;
  fully_allocated_count: number;
  total_receipts_amount: string;
  total_disbursements_amount: string;
  total_allocated_amount: string;
  total_unallocated_amount: string;
  unallocated_receipts: string;
  unallocated_disbursements: string;
}

export interface AvailableAllocatableDocument {
  id: number;
  document_type: "invoice" | "bill";
  document_number: string;
  date: string;
  due_date: string | null;
  total_amount: string;
  amount_paid: string;
  balance_due: string;
  status: string;
}

export const getPayments = (params?: {
  payment_type?: string;
  status?: string;
  allocation_status?: string;
  payment_source_type?: string;
  customer?: number | string;
  vendor?: number | string;
  search?: string;
  ordering?: string;
}) => api.get('/api/accounting/payments/', { params });

export const getPayment = (id: number | string) =>
  api.get(`/api/accounting/payments/${id}/`);

export const createPayment = (data: {
  payment_type: "customer_receipt" | "vendor_payment";
  amount: number | string;
  payment_date?: string;
  customer_id?: number | string;
  vendor_id?: number | string;
  payment_source_type?: "bank" | "cash";
  bank_account_id?: number | string;
  cash_account_id?: number | string;
  payment_method?: string;
  reference?: string;
  external_reference?: string;
  notes?: string;
  auto_post?: boolean;
  allocations?: { invoice_id?: number; bill_id?: number; amount: number | string }[];
}) => api.post('/api/accounting/payments/', data);

export const postPayment = (id: number | string, data?: { allocations?: any[] }) =>
  api.post(`/api/accounting/payments/${id}/post/`, data || {});

export const allocatePayment = (
  id: number | string,
  allocations: { invoice_id?: number; bill_id?: number; amount: number | string; notes?: string }[]
) => api.post(`/api/accounting/payments/${id}/allocate/`, { allocations });

export const reversePayment = (id: number | string, data: { reason: string }) =>
  api.post(`/api/accounting/payments/${id}/reverse/`, data);

export const cancelPayment = (id: number | string) =>
  api.post(`/api/accounting/payments/${id}/cancel/`);

export const getAvailableDocumentsForPayment = (id: number | string) =>
  api.get(`/api/accounting/payments/${id}/available-documents/`);

export const getPaymentAuditTrail = (id: number | string) =>
  api.get(`/api/accounting/payments/${id}/audit-trail/`);

export const getPaymentsSummary = () =>
  api.get('/api/accounting/payments/summary/');

export const unallocatePaymentAllocation = (allocationId: number | string) =>
  api.post(`/api/accounting/payment-allocations/${allocationId}/unallocate/`);


// =============================================================================
// BLUEPRINT SECTION #19 — TAX LAYER INTERFACES & APIS
// =============================================================================

export interface TaxCodeItem {
  id: number;
  code: string;
  name: string;
  description: string;
  rate: string | number;
  tax_type: "sales" | "purchase" | "both" | "other";
  calculation_mode: "exclusive" | "inclusive";
  tax_account: number;
  tax_account_code: string;
  tax_account_name: string;
  is_recoverable: boolean;
  is_active: boolean;
  effective_from: string | null;
  effective_to: string | null;
  metadata: Record<string, any>;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaxTransactionLineItem {
  id: number;
  tax_code: number | null;
  tax_code_str: string;
  tax_code_name: string;
  tax_account: number;
  tax_account_code: string;
  tax_account_name: string;
  source_module: string;
  source_id: string;
  source_reference: string;
  source_line_id: string;
  taxable_amount: string | number;
  tax_rate: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  calculation_mode: string;
  transaction_date: string;
  journal_entry: number | null;
  journal_entry_number: string | null;
  is_posted: boolean;
  is_reversed: boolean;
  reversed_at: string | null;
  reversal_reference: string;
  reversal_journal_entry: number | null;
  reversal_journal_entry_number: string | null;
  created_by_name: string | null;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface TaxAdjustmentItem {
  id: number;
  adjustment_number: string;
  tax_code: number | null;
  tax_code_str: string;
  original_tax_line: number | null;
  tax_account: number;
  tax_account_code: string;
  tax_account_name: string;
  offset_account: number;
  offset_account_code: string;
  offset_account_name: string;
  adjustment_direction: "increase_liability" | "decrease_liability" | "increase_credit" | "decrease_credit";
  taxable_amount: string | number;
  tax_amount: string | number;
  adjustment_date: string;
  reason: string;
  status: "draft" | "posted" | "cancelled" | "reversed";
  journal_entry: number | null;
  journal_entry_number: string | null;
  reversal_journal_entry: number | null;
  reversal_journal_entry_number: string | null;
  created_by_name: string | null;
  posted_by_name: string | null;
  posted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaxSummaryResponse {
  total_taxable_amount: number;
  total_tax_amount: number;
  total_gross_amount: number;
  total_transactions_count: number;
  active_tax_codes_count: number;
  by_code: {
    tax_code_id: number;
    code: string;
    name: string;
    rate: number;
    calculation_mode: string;
    tax_account_id: number;
    tax_account_name: string;
    is_active: boolean;
    taxable_amount: number;
    tax_amount: number;
    transaction_count: number;
  }[];
  by_account: {
    account_id: number;
    account_code: string;
    account_name: string;
    category: string;
    taxable_amount: number;
    tax_amount: number;
    transaction_count: number;
  }[];
  by_module: {
    module: string;
    taxable_amount: number;
    tax_amount: number;
    transaction_count: number;
  }[];
}

export interface TaxReportResponse {
  records: {
    id: number;
    transaction_date: string;
    source_module: string;
    source_id: string;
    source_reference: string;
    tax_code_id: number | null;
    tax_code: string;
    tax_code_name: string;
    tax_rate: number;
    taxable_amount: number;
    tax_amount: number;
    total_amount: number;
    calculation_mode: string;
    tax_account_id: number;
    tax_account_code: string;
    tax_account_name: string;
    journal_entry_id: number | null;
    journal_number: string | null;
    is_posted: boolean;
    is_reversed: boolean;
    reversed_at: string | null;
    reversal_reference: string;
  }[];
  summary: {
    total_taxable_amount: number;
    total_tax_amount: number;
    total_reversed_tax_amount: number;
    records_count: number;
  };
  account_reconciliations: {
    account_id: number;
    account_code: string;
    account_name: string;
    category: string;
    tax_lines_total: number;
    gl_net_posted: number;
    variance: number;
    is_reconciled: boolean;
  }[];
}

export interface TaxAuditLogItem {
  id: number;
  action: string;
  tax_code: number | null;
  tax_code_str: string;
  tax_line: number | null;
  tax_adjustment: number | null;
  actor: number | null;
  actor_name: string | null;
  details: Record<string, any>;
  notes: string;
  created_at: string;
}

export const getTaxCodes = (params?: {
  tax_type?: string;
  calculation_mode?: string;
  is_active?: boolean | string;
  search?: string;
}) => api.get('/api/accounting/tax-codes/', { params });

export const getTaxCode = (id: number | string) =>
  api.get(`/api/accounting/tax-codes/${id}/`);

export const createTaxCode = (data: {
  code: string;
  name: string;
  description?: string;
  rate: number | string;
  tax_type?: string;
  calculation_mode?: string;
  tax_account: number | string;
  is_recoverable?: boolean;
  is_active?: boolean;
  effective_from?: string | null;
  effective_to?: string | null;
}) => api.post('/api/accounting/tax-codes/', data);

export const updateTaxCode = (id: number | string, data: Partial<any>) =>
  api.patch(`/api/accounting/tax-codes/${id}/`, data);

export const toggleTaxCodeActive = (id: number | string) =>
  api.post(`/api/accounting/tax-codes/${id}/toggle-active/`);

export const seedDefaultTaxCodes = () =>
  api.post('/api/accounting/tax-codes/seed-defaults/');

export const calculateTaxPreview = (data: {
  amount: number | string;
  tax_code_id?: number | string | null;
  tax_rate?: number | string | null;
  calculation_mode?: string;
  precision?: number;
}) => api.post('/api/accounting/taxes/calculate/', data);

export const getTaxSummary = (params?: {
  start_date?: string;
  end_date?: string;
  tax_code_id?: number | string;
  account_id?: number | string;
}) => api.get<TaxSummaryResponse>('/api/accounting/taxes/summary/', { params });

export const getTaxReport = (params?: {
  start_date?: string;
  end_date?: string;
  tax_code_id?: number | string;
  account_id?: number | string;
  source_module?: string;
}) => api.get<TaxReportResponse>('/api/accounting/taxes/report/', { params });

export const getTaxTransactionLines = (params?: {
  source_module?: string;
  is_posted?: boolean | string;
  is_reversed?: boolean | string;
  tax_code?: number | string;
  tax_account?: number | string;
  search?: string;
}) => api.get('/api/accounting/tax-lines/', { params });

export const reverseTaxTransactionLine = (id: number | string, data: { reason: string }) =>
  api.post(`/api/accounting/tax-lines/${id}/reverse/`, data);

export const getTaxAdjustments = (params?: {
  status?: string;
  adjustment_direction?: string;
  search?: string;
}) => api.get('/api/accounting/tax-adjustments/', { params });

export const createTaxAdjustment = (data: {
  tax_code_id?: number | string | null;
  original_tax_line_id?: number | string | null;
  tax_account_id?: number | string;
  offset_account_id: number | string;
  adjustment_direction: string;
  taxable_amount?: number | string;
  tax_amount: number | string;
  adjustment_date?: string;
  reason: string;
  auto_post?: boolean;
}) => api.post('/api/accounting/tax-adjustments/', data);

export const postTaxAdjustment = (id: number | string) =>
  api.post(`/api/accounting/tax-adjustments/${id}/post/`);

export const reverseTaxAdjustment = (id: number | string, data: { reason: string }) =>
  api.post(`/api/accounting/tax-adjustments/${id}/reverse/`, data);

export const getTaxAuditTrail = () =>
  api.get<TaxAuditLogItem[]>('/api/accounting/taxes/audit-trail/');

// ============================================================================
// BLUEPRINT SECTION #22 — FINANCIAL REPORTS API SUITE
// ============================================================================

export interface ReportAccountRow {
  account_id: number | null;
  code: string;
  name: string;
  account_type: string;
  amount: number | string;
  prior_amount?: number | string;
  variance_amount?: number | string;
  variance_pct?: number | string;
  is_computed?: boolean;
}

export interface ProfitAndLossReport {
  report_type: string;
  company_name: string;
  currency: string;
  start_date: string;
  end_date: string;
  period_id?: number | null;
  period_name?: string;
  fiscal_year_id?: number | null;
  fiscal_year_name?: string;
  compare_to?: string | null;
  comparative_start_date?: string | null;
  comparative_end_date?: string | null;
  sections: {
    revenue: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    cogs: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    gross_profit: {
      title: string;
      amount: number | string;
      margin_pct: number | string;
      prior_amount?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    operating_expenses: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    operating_income: {
      title: string;
      amount: number | string;
      margin_pct: number | string;
      prior_amount?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    other_expenses: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
    net_profit: {
      title: string;
      amount: number | string;
      margin_pct: number | string;
      prior_amount?: number | string;
      variance_amount?: number | string;
      variance_pct?: number | string;
    };
  };
  summary: {
    total_revenue: number | string;
    total_cogs: number | string;
    gross_profit: number | string;
    gross_margin_pct: number | string;
    total_opex: number | string;
    operating_income: number | string;
    net_profit: number | string;
    net_margin_pct: number | string;
  };
}

export interface BalanceSheetReport {
  report_type: string;
  company_name: string;
  currency: string;
  as_of_date: string;
  period_id?: number | null;
  period_name?: string;
  fiscal_year_id?: number | null;
  fiscal_year_name?: string;
  compare_to?: string | null;
  comparative_as_of_date?: string | null;
  is_balanced: boolean;
  discrepancy: number | string;
  sections: {
    current_assets: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
    };
    non_current_assets: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
    };
    total_assets: {
      title: string;
      amount: number | string;
      prior_amount?: number | string;
    };
    current_liabilities: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
    };
    non_current_liabilities: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
    };
    total_liabilities: {
      title: string;
      amount: number | string;
      prior_amount?: number | string;
    };
    equity: {
      title: string;
      accounts: ReportAccountRow[];
      total: number | string;
      prior_total?: number | string;
    };
    total_liabilities_and_equity: {
      title: string;
      amount: number | string;
      prior_amount?: number | string;
    };
  };
  summary: {
    total_assets: number | string;
    total_liabilities: number | string;
    total_equity: number | string;
    total_liabilities_and_equity: number | string;
    is_balanced: boolean;
    discrepancy: number | string;
  };
}

export interface CashFlowReport {
  report_type: string;
  company_name: string;
  currency: string;
  start_date: string;
  end_date: string;
  period_id?: number | null;
  period_name?: string;
  fiscal_year_id?: number | null;
  fiscal_year_name?: string;
  operating_activities: {
    title: string;
    net_profit: number | string;
    adjustments: { name: string; amount: number | string }[];
    total_adjustments: number | string;
    net_operating_cash: number | string;
  };
  investing_activities: {
    title: string;
    items: { name: string; amount: number | string }[];
    net_investing_cash: number | string;
  };
  financing_activities: {
    title: string;
    items: { name: string; amount: number | string }[];
    net_financing_cash: number | string;
  };
  summary: {
    net_operating_cash: number | string;
    net_investing_cash: number | string;
    net_financing_cash: number | string;
    net_change_in_cash: number | string;
    beginning_cash: number | string;
    ending_cash_calculated: number | string;
    ending_cash_actual: number | string;
    cash_reconciled: boolean;
  };
}

export interface InventoryValuationReport {
  report_type: string;
  company_name: string;
  currency: string;
  start_date: string;
  end_date: string;
  items: {
    account_id: number;
    code: string;
    name: string;
    account_type: string;
    opening_valuation: number | string;
    receipts_additions: number | string;
    issues_consumption: number | string;
    closing_valuation: number | string;
  }[];
  summary: {
    total_opening_valuation: number | string;
    total_receipts_additions: number | string;
    total_issues_consumption: number | string;
    total_closing_valuation: number | string;
  };
}

export interface ManufacturingCostReport {
  report_type: string;
  company_name: string;
  currency: string;
  start_date: string;
  end_date: string;
  cost_components: {
    name: string;
    account_code: string;
    amount: number | string;
  }[];
  kpis: {
    prime_cost: number | string;
    conversion_cost: number | string;
    total_manufacturing_costs: number | string;
    wip_beginning: number | string;
    wip_ending: number | string;
    wip_net_change: number | string;
    cost_of_goods_manufactured: number | string;
  };
}

export interface AccountReconciliationReport {
  report_type: string;
  company_name: string;
  currency: string;
  as_of_date: string;
  all_reconciled: boolean;
  reconciliations: {
    module: string;
    gl_account: string;
    gl_balance: number | string;
    subledger_balance: number | string;
    variance: number | string;
    status: "reconciled" | "discrepancy";
  }[];
}

export const getProfitAndLossReport = (params?: {
  start_date?: string;
  end_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
  compare_to?: string;
}) => api.get<ProfitAndLossReport>('/api/accounting/reports/profit-and-loss/', { params });

export const getBalanceSheetReport = (params?: {
  as_of_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
  compare_to?: string;
}) => api.get<BalanceSheetReport>('/api/accounting/reports/balance-sheet/', { params });

export const getCashFlowStatementReport = (params?: {
  start_date?: string;
  end_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
}) => api.get<CashFlowReport>('/api/accounting/reports/cash-flow/', { params });

export const getFinancialTrialBalanceReport = (params?: {
  period_id?: number | string;
  fiscal_year_id?: number | string;
  as_of_date?: string;
  start_date?: string;
  end_date?: string;
  search?: string;
  category?: string;
  compare_to?: string;
}) => api.get<any>('/api/accounting/reports/trial-balance/', { params });

export const getInventoryValuationReport = (params?: {
  as_of_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
}) => api.get<InventoryValuationReport>('/api/accounting/reports/inventory-valuation/', { params });

export const getManufacturingCostReport = (params?: {
  start_date?: string;
  end_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
}) => api.get<ManufacturingCostReport>('/api/accounting/reports/manufacturing-cost/', { params });

export const getAccountReconciliationReport = (params?: {
  as_of_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
}) => api.get<AccountReconciliationReport>('/api/accounting/reports/reconciliations/', { params });

export const getReportDrillDown = (params: {
  account_id: number | string;
  start_date?: string;
  end_date?: string;
  period_id?: number | string;
  fiscal_year_id?: number | string;
}) => api.get<any>('/api/accounting/reports/drill-down/', { params });

export const exportFinancialReportUrl = (reportType: string, format: "csv" | "json", params?: Record<string, string | number | undefined>) => {
  const query = new URLSearchParams();
  query.append("report_type", reportType);
  query.append("export_format", format);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        query.append(k, String(v));
      }
    });
  }
  return `/api/accounting/reports/export/?${query.toString()}`;
};


// ============================================================================
// BLUEPRINT SECTION #23 — ACCOUNTING DASHBOARD API
// ============================================================================

export interface DashboardCashAccount {
  id: number;
  bank_name: string;
  account_number_masked: string;
  currency: string;
  current_balance: number | string;
  ledger_account_code: string;
  ledger_account_name: string;
}

export interface DashboardAgingBracket {
  bracket: string;
  amount: number | string;
}

export interface DashboardDebtorCreditor {
  customer_id?: number;
  customer_name?: string;
  vendor_id?: number;
  vendor_name?: string;
  total_balance: number | string;
  overdue_balance: number | string;
}

export interface DashboardMonthlyTrend {
  month: string;
  year: number;
  month_num: number;
  revenue: number | string;
  cogs: number | string;
  opex: number | string;
  total_expenses: number | string;
  net_profit: number | string;
}

export interface DashboardInventoryItem {
  category: string;
  code: string;
  value: number | string;
}

export interface DashboardRecentTransaction {
  id: number;
  entry_number: string;
  transaction_date: string;
  reference: string;
  description: string;
  entry_type: string;
  status: string;
  source_module: string;
  amount: number | string;
}

export interface AccountingDashboardResponse {
  company_name: string;
  currency: string;
  date_filter: string;
  start_date: string;
  end_date: string;
  fiscal_year_id: number | null;
  period_id: number | null;
  cash_bank: {
    total_cash_and_bank: number | string;
    accounts_count: number;
    accounts: DashboardCashAccount[];
  };
  receivables: {
    total_receivables: number | string;
    current_due: number | string;
    overdue_receivables: number | string;
    overdue_percentage: number | string;
    aging_brackets: DashboardAgingBracket[];
    top_debtors: DashboardDebtorCreditor[];
  };
  payables: {
    total_payables: number | string;
    current_due: number | string;
    overdue_payables: number | string;
    overdue_percentage: number | string;
    aging_brackets: DashboardAgingBracket[];
    top_creditors: DashboardDebtorCreditor[];
  };
  profitability: {
    total_revenue: number | string;
    total_cogs: number | string;
    gross_profit: number | string;
    gross_margin_pct: number | string;
    total_opex: number | string;
    operating_income: number | string;
    operating_margin_pct: number | string;
    other_expenses: number | string;
    net_profit: number | string;
    net_margin_pct: number | string;
  };
  revenue_expense_trends: DashboardMonthlyTrend[];
  inventory: {
    total_inventory_value: number | string;
    raw_materials_value: number | string;
    work_in_progress_value: number | string;
    finished_goods_value: number | string;
    breakdown: DashboardInventoryItem[];
  };
  production_cost: {
    direct_materials: number | string;
    direct_labor: number | string;
    factory_overhead: number | string;
    prime_cost: number | string;
    conversion_cost: number | string;
    total_manufacturing_costs: number | string;
    wip_net_change: number | string;
    cost_of_goods_manufactured: number | string;
    scrap_loss: number | string;
    manufacturing_variances: number | string;
  };
  unreconciled_bank: {
    unreconciled_count: number;
    unreconciled_amount: number | string;
    last_reconciliation_date: string | null;
    last_reconciliation_status: string;
  };
  pending_approvals: {
    pending_journals_count: number;
    pending_journals_amount: number | string;
    draft_journals_count: number;
    total_pending_count: number;
  };
  period_closing: {
    fiscal_year: {
      id: number;
      name: string;
      is_closed: boolean;
      start_date: string;
      end_date: string;
    } | null;
    current_period: {
      id: number;
      name: string;
      period_number: number;
      status: string;
    } | null;
    open_periods_count: number;
    locked_periods_count: number;
    closed_periods_count: number;
    is_ready_to_close: boolean;
  };
  recent_transactions: DashboardRecentTransaction[];
}

export const getAccountingDashboard = (params?: {
  date_filter?: string;
  start_date?: string;
  end_date?: string;
  fiscal_year_id?: number | string;
  period_id?: number | string;
}) => api.get<AccountingDashboardResponse>('/api/accounting/dashboard/', { params });

// ==============================================================================
// BLUEPRINT SECTION #24 — DATABASE ARCHITECTURE API
// ==============================================================================

export interface DatabaseEntityCatalogItem {
  entity: string;
  purpose: string;
  django_model: string;
  app_label: string;
  table_name: string;
  key_fields: string[];
  relationships: string;
  is_tenant_root: boolean;
  tenant_scoped: boolean;
  status: string;
  count: number;
}

export interface ERDFlowStep {
  entity: string;
  role: string;
  arrow: string | null;
}

export interface ERDFlow {
  id: string;
  name: string;
  flow_type: string;
  steps: ERDFlowStep[];
  description: string;
}

export interface CrossDomainRelationship {
  source: string;
  target: string;
  cardinality: string;
  purpose: string;
  field_mapping: string;
}

export interface DataDesignRule {
  rule_id: string;
  name: string;
  description: string;
  status: string;
}

export interface DatabaseArchitectureMetadata {
  tenant: {
    company_id: number;
    company_name: string;
    currency: string;
  };
  summary: {
    total_logical_entities: number;
    total_active_tables: number;
    total_accounting_records: number;
    tenant_isolation_mode: string;
    schema_conformance: string;
  };
  entities: DatabaseEntityCatalogItem[];
  erd_flows: ERDFlow[];
  cross_domain_relationships: CrossDomainRelationship[];
  data_design_rules: DataDesignRule[];
}

export interface DatabaseIntegrityCheck {
  check_id: string;
  name: string;
  status: "PASS" | "FAIL" | "WARN";
  count_checked: number;
  anomalies_found: number;
  details: string;
}

export interface DatabaseIntegrityResponse {
  status: "HEALTHY" | "WARNING" | "FAIL";
  overall_errors: number;
  overall_warnings: number;
  total_checks: number;
  passing_checks: number;
  timestamp: string;
  checks: DatabaseIntegrityCheck[];
}

export const getDatabaseArchitectureMetadata = () =>
  api.get<DatabaseArchitectureMetadata>('/api/accounting/database-architecture/');

export const getDatabaseIntegrity = () =>
  api.get<DatabaseIntegrityResponse>('/api/accounting/database-architecture/integrity/');

export const runDatabaseIntegrityVerification = () =>
  api.post<DatabaseIntegrityResponse>('/api/accounting/database-architecture/verify/');

// ==============================================================================
// BLUEPRINT SECTION #25 — API ARCHITECTURE
// ==============================================================================

export interface APIEndpointItem {
  method: string;
  url: string;
  purpose: string;
  permissions: string;
  service_layer: string;
  status: string;
}

export interface APICategory {
  category_id: string;
  name: string;
  description: string;
  endpoints: APIEndpointItem[];
}

export interface APIArchitecturalConcern {
  concern_id: string;
  name: string;
  description: string;
  implementation: string;
  status: string;
}

export interface APILayer {
  layer_number: number;
  name: string;
  responsibilities: string[];
  components: string[];
}

export interface APILayeredArchitecture {
  layers: APILayer[];
  principle: string;
}

export interface APIArchitectureMetadata {
  tenant: {
    company_id: number;
    company_name: string;
  };
  summary: {
    title: string;
    total_categories: number;
    total_documented_endpoints: number;
    architecture_pattern: string;
    authentication_mode: string;
    authorization_mode: string;
    conformance: string;
  };
  categories: APICategory[];
  concerns: APIArchitecturalConcern[];
  layered_architecture: APILayeredArchitecture;
}

export interface APIHealthCheck {
  check_id: string;
  name: string;
  status: "PASS" | "FAIL" | "WARN";
  details: string;
}

export interface APIHealthResponse {
  status: "HEALTHY" | "WARNING" | "FAIL";
  overall_errors: number;
  overall_warnings: number;
  total_checks: number;
  passing_checks: number;
  timestamp: string;
  checks: APIHealthCheck[];
}

export interface JournalValidationResponse {
  entry_number: string;
  status: string;
  is_valid: boolean;
  total_debit: string;
  total_credit: string;
  difference: string;
  errors: string[];
  warnings: string[];
}

export const getAPIArchitectureMetadata = () =>
  api.get<APIArchitectureMetadata>('/api/accounting/api-architecture/');

export const getAPIArchitectureHealth = () =>
  api.get<APIHealthResponse>('/api/accounting/api-architecture/health/');

export const runAPIArchitectureVerification = () =>
  api.post<APIHealthResponse>('/api/accounting/api-architecture/verify/');

export const activateAccount = (id: number) =>
  api.post(`/api/accounting/accounts/${id}/activate/`);

export const deactivateAccount = (id: number) =>
  api.post(`/api/accounting/accounts/${id}/deactivate/`);

export const validateJournalEntry = (id: number) =>
  api.get<JournalValidationResponse>(`/api/accounting/journal-entries/${id}/validate/`);

// Blueprint Section #26 — Frontend / UI Architecture
export interface UISubScreen {
  screen_id: string;
  name: string;
  key_elements: string[];
  main_actions: string[];
}

export interface UINavigationItem {
  nav_id: string;
  order: number;
  title: string;
  tab_id: string;
  icon: string;
  description: string;
  sub_screens: UISubScreen[];
}

export interface UIPrinciple {
  principle_id: string;
  title: string;
  description: string;
  enforcement_layer: string;
  implementation_evidence: string;
}

export interface UIArchitectureMetadata {
  status: string;
  blueprint_section: string;
  company: {
    id: number;
    name: string;
  };
  metrics: {
    total_navigation_nodes: number;
    total_sub_screens: number;
    total_ui_principles: number;
    total_screen_actions: number;
    total_accounts: number;
    active_accounts: number;
    total_journals: number;
    posted_journals: number;
    draft_journals: number;
    bank_accounts: number;
    expenses: number;
    tax_codes: number;
    fiscal_years: number;
    accounting_periods: number;
  };
  navigation_hierarchy: UINavigationItem[];
  ui_principles: UIPrinciple[];
}

export interface UIHealthCheck {
  check_id: string;
  name: string;
  category: string;
  order?: number;
  status: "PASS" | "FAIL" | "WARN";
  details: string;
}

export interface UIHealthResponse {
  status: "HEALTHY" | "WARNING" | "FAIL";
  overall_errors: number;
  overall_warnings: number;
  total_checks: number;
  passing_checks: number;
  timestamp: string;
  checks: UIHealthCheck[];
}

export const getUIArchitectureMetadata = () =>
  api.get<UIArchitectureMetadata>('/api/accounting/ui-architecture/');

export const getUIArchitectureHealth = () =>
  api.get<UIHealthResponse>('/api/accounting/ui-architecture/health/');

export const runUIArchitectureVerification = () =>
  api.post<UIHealthResponse>('/api/accounting/ui-architecture/verify/');

// Blueprint Section #27 — Roles & Permissions
export interface AccountingRole {
  role_id: string;
  name: string;
  category: string;
  description: string;
  mapped_base_roles: string[];
  responsibilities: string;
  allowed_actions: string[];
  can_post: boolean;
  can_approve: boolean;
  can_reverse: boolean;
  can_close_period: boolean;
}

export interface ActionRoleMatrixItem {
  action_id: string;
  name: string;
  description: string;
  permissions: Record<string, string>;
}

export interface PermissionGranularityItem {
  permission: string;
  name: string;
  description: string;
}

export interface UserEffectivePermissionItem {
  name: string;
  permission_level: string;
  can_execute: boolean;
}

export interface CurrentUserPermissions {
  id: number | null;
  username: string;
  base_role: string;
  resolved_accounting_role: string;
  accounting_role_title: string;
  effective_permissions: Record<string, UserEffectivePermissionItem>;
}

export interface RolesPermissionsMetadata {
  status: string;
  blueprint_section: string;
  company: {
    id: number;
    name: string;
  };
  current_user: CurrentUserPermissions;
  metrics: {
    total_accounting_roles: number;
    total_matrix_actions: number;
    total_granularity_levels: number;
    total_pipeline_stages: number;
    company_users: number;
    authorized_finance_users: number;
  };
  roles: AccountingRole[];
  action_matrix: ActionRoleMatrixItem[];
  granularity: PermissionGranularityItem[];
  pipeline_stages: string[];
}

export interface PipelineStepTrace {
  step: string;
  status: string;
  detail: string;
}

export interface PermissionCheckResponse {
  allowed: boolean;
  decision: "ALLOW" | "DENY";
  permission_level?: string;
  role_id?: string;
  role_name?: string;
  reason: string;
  pipeline: PipelineStepTrace[];
}

export interface RolesHealthCheck {
  check_id: string;
  name: string;
  category: string;
  status: "PASS" | "FAIL" | "WARN";
  details: string;
}

export interface RolesHealthResponse {
  status: "HEALTHY" | "WARNING" | "FAIL";
  overall_errors: number;
  overall_warnings: number;
  total_checks: number;
  passing_checks: number;
  timestamp: string;
  checks: RolesHealthCheck[];
}

export const getRolesPermissionsMetadata = () =>
  api.get<RolesPermissionsMetadata>('/api/accounting/roles-permissions/');

export const getMyAccountingPermissions = () =>
  api.get<CurrentUserPermissions>('/api/accounting/roles-permissions/my-permissions/');

export const checkAccountingPermission = (action: string, simulated_role?: string) =>
  api.post<PermissionCheckResponse>('/api/accounting/roles-permissions/check/', { action, simulated_role });

export const getRolesPermissionsHealth = () =>
  api.get<RolesHealthResponse>('/api/accounting/roles-permissions/health/');

export const runRolesPermissionsVerification = () =>
  api.post<RolesHealthResponse>('/api/accounting/roles-permissions/verify/');

// ==========================================
// Blueprint Section #28: Approval Workflow
// ==========================================

export interface ApprovalPolicy {
  id: number;
  module: string;
  module_display: string;
  standard_threshold: number;
  high_value_threshold: number;
  approver_role: string;
  high_value_approver_role: string;
  enforce_segregation_of_duties: boolean;
  allow_emergency_override: boolean;
  is_active: boolean;
}

export interface ApprovalQueueItem {
  id: number;
  document_type: string;
  document_number: string;
  title: string;
  amount: number;
  status: string;
  routing_tier: 'standard' | 'high_value' | 'auto';
  required_role: string;
  requester: string;
  submitted_at: string;
  days_waiting: number;
  can_approve: boolean;
  segregation_blocked: boolean;
  explanation?: string;
  category?: string;
}

export interface ApprovalSummaryMetrics {
  pending_count: number;
  pending_amount: number;
  high_value_count: number;
  approved_last_30d: number;
  rejected_last_30d: number;
  emergency_overrides_last_30d: number;
  thresholds: any[];
}

export interface ApprovalAuditRecord {
  id: number;
  document_type: string;
  document_id: string;
  document_number: string;
  amount: number;
  action: string;
  actor: string;
  actor_role: string;
  rejection_reason?: string;
  emergency_reason?: string;
  notes?: string;
  routing_tier: string;
  timestamp: string;
}

export const getApprovalQueue = (module?: string) =>
  api.get<ApprovalQueueItem[]>(`/api/accounting/approval-workflow/queue/${module ? `?module=${module}` : ''}`);

export const getApprovalPolicies = () =>
  api.get<ApprovalPolicy[]>('/api/accounting/approval-workflow/policies/');

export const updateApprovalPolicy = (policyData: Partial<ApprovalPolicy>) =>
  api.post<ApprovalPolicy>('/api/accounting/approval-workflow/policies/', policyData);

export const submitForApproval = (document_type: string, document_id: number | string, notes?: string) =>
  api.post<{ status: string; routing_tier: string }>('/api/accounting/approval-workflow/submit/', {
    document_type,
    document_id,
    notes,
  });

export const approveApprovalItem = (document_type: string, document_id: number | string, notes?: string) =>
  api.post<{ status: string; approved_at: string }>('/api/accounting/approval-workflow/approve/', {
    document_type,
    document_id,
    notes,
  });

export const rejectApprovalItem = (document_type: string, document_id: number | string, reason: string) =>
  api.post<{ status: string; rejection_reason: string }>('/api/accounting/approval-workflow/reject/', {
    document_type,
    document_id,
    reason,
  });

export const emergencyOverridePosting = (document_type: string, document_id: number | string, emergency_reason: string) =>
  api.post<{ status: string; is_emergency: boolean }>('/api/accounting/approval-workflow/emergency-override/', {
    document_type,
    document_id,
    emergency_reason,
  });

export const getApprovalAuditHistory = (document_type?: string, document_id?: string) => {
  const params = new URLSearchParams();
  if (document_type) params.append('document_type', document_type);
  if (document_id) params.append('document_id', document_id);
  const query = params.toString() ? `?${params.toString()}` : '';
  return api.get<ApprovalAuditRecord[]>(`/api/accounting/approval-workflow/history/${query}`);
};

export const getApprovalSummaryMetrics = () =>
  api.get<ApprovalSummaryMetrics>('/api/accounting/approval-workflow/summary/');

export const getItemHistory = (itemId: number) => api.get(`/api/inventory/items/${itemId}/history/`);
export const closeSalesOrder = (id: number) => api.post(`/api/sales/sales-orders/${id}/close_order/`);
export const getSalesProfitSummary = () => api.get('/api/sales/sales-orders/profit_summary/');
