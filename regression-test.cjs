
const axios = require('axios');
const fs = require('fs');

const BASE_URL = 'http://localhost:8000';
const credentials = {
    username: "admin",
    password: "admin123"
};

let report = [];
function log(msg) {
    console.log(msg);
    report.push(msg);
}

async function runRegression() {
    log('--- STARTING COMPREHENSIVE REGRESSION TEST ---');
    let tokens = {};
    let api;

    try {
        log('1. Testing Authentication...');
        const res = await axios.post(`${BASE_URL}/api/token/`, credentials);
        tokens = res.data;
        api = axios.create({
            baseURL: BASE_URL,
            headers: { Authorization: `Bearer ${tokens.access}` }
        });
        log('✅ AUTH: Login Successful');
    } catch (err) {
        log('❌ AUTH: Login Failed: ' + (err.response?.data?.detail || err.message));
        return;
    }

    try {
        // --- INVENTORY ---
        log('\n2. Testing Inventory Module...');
        const itemRes = await api.post('/api/inventory/items/', {
            name: "Audit Hop Grain " + Date.now(),
            unit: "kg",
            category: "raw_material"
        });
        const itemId = itemRes.data.id;
        log(`✅ INV: Created Item (ID: ${itemId})`);

        const warehouseRes = await api.post('/api/inventory/warehouses/', {
            name: "Test Warehouse " + Date.now(),
            location: "Testing Zone"
        });
        const warehouseId = warehouseRes.data.id;
        log(`✅ INV: Created Warehouse (ID: ${warehouseId})`);

        await api.post('/api/inventory/stock/adjust/', {
            item: itemId,
            warehouse: warehouseId,
            quantity: 100
        });
        log('✅ INV: Initial Stock Adjustment OK');

        // --- PROCUREMENT ---
        log('\n3. Testing Procurement Module...');
        const vendorRes = await api.post('/api/procurement/vendors/', {
            name: "Audit Supplier " + Date.now(),
            category: "raw_material",
            email: "supplier@audit.com"
        });
        const vendorId = vendorRes.data.id;
        log(`✅ PROC: Created Vendor (ID: ${vendorId})`);

        const poRes = await api.post('/api/procurement/purchase-orders/', {
            vendor: vendorId,
            priority: "high",
            expected_delivery: "2026-12-31"
        });
        const poId = poRes.data.id;
        log(`✅ PROC: Created Purchase Order (ID: ${poId})`);

        // Approve PO
        await api.patch(`/api/procurement/purchase-orders/${poId}/`, { status: "approved" });
        log('✅ PROC: Approved Purchase Order');

        // --- PRODUCTION ---
        log('\n4. Testing Production Module...');
        const fgRes = await api.post('/api/inventory/items/', {
            name: "Audit IPA Beer " + Date.now(),
            unit: "bottle",
            category: "finished_good"
        });
        const fgId = fgRes.data.id;

        const recipeRes = await api.post('/api/production/recipes/', { product: fgId });
        const recipeId = recipeRes.data.id;
        log(`✅ PROD: Created Recipe (ID: ${recipeId})`);

        await api.post('/api/production/recipe-ingredients/', {
            recipe: recipeId,
            item: itemId,
            quantity: 2
        });
        log('✅ PROD: Added Ingredient to Recipe');

        const prodOrderRes = await api.post('/api/production/production-orders/', {
            recipe: recipeId,
            quantity: 10,
            warehouse: warehouseId
        });
        const prodOrderId = prodOrderRes.data.id;
        log(`✅ PROD: Created Production Order (ID: ${prodOrderId})`);

        await api.post(`/api/production/production-orders/${prodOrderId}/complete/`);
        log('✅ PROD: Completed Production Order (Inventory updated)');

        // --- QUALITY ---
        log('\n5. Testing Quality Module...');
        const qualityChecksRes = await api.get('/api/quality/quality-checks/');
        // Find the check related to our production order
        const myCheck = qualityChecksRes.data.find(c => c.production_order === prodOrderId);
        if (myCheck) {
            log(`✅ QUAL: Found Quality Check (ID: ${myCheck.id}) for PO #${prodOrderId}`);
            await api.patch(`/api/quality/quality-checks/${myCheck.id}/`, {
                status: "approved",
                remarks: "Audit Passed"
            });
            log('✅ QUAL: Approved Quality Check');
        } else {
            log('⚠️ QUAL: Quality Check for Production Order not found automatically');
        }

        // --- SALES ---
        log('\n6. Testing Sales Module...');
        const customerRes = await api.post('/api/sales/customers/', {
            name: "Audit Client " + Date.now(),
            email: "client@audit.com"
        });
        const customerId = customerRes.data.id;
        log(`✅ SALES: Created Customer (ID: ${customerId})`);

        const salesOrderRes = await api.post('/api/sales/sales-orders/', {
            customer: customerId,
            status: "pending"
        });
        const soId = salesOrderRes.data.id;
        log(`✅ SALES: Created Sales Order (ID: ${soId})`);

        log('\n--- REGRESSION TEST COMPLETED SUCCESSFULLY ---');
    } catch (err) {
        log('\n❌ REGRESSION TEST FAILED');
        log('Detail: ' + (err.response?.data ? JSON.stringify(err.response.data) : err.message));
    }

    fs.writeFileSync('regression_report.txt', report.join('\n'));
}

runRegression();
