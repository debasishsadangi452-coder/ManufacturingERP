
const axios = require('axios');
const fs = require('fs');

const BASE_URL = 'https://manufacturingerp-production.up.railway.app';
const credentials = {
    username: "l-qV1iXyF7A0zxOvC0dAx.d@8NpDhqy5CKWKFqKJVjt3WjM4mSjx9sjAQma_Mhy0j-TukiC@yJk3n",
    password: "string"
};

let report = [];
function log(msg) {
    console.log(msg);
    report.push(msg);
}

async function testAPIs() {
    log('--- Starting API Integration Test ---');
    let tokens = {};

    try {
        const res = await axios.post(`${BASE_URL}/api/token/`, credentials);
        tokens = res.data;
        log('AUTH: Login Successful');
    } catch (err) {
        log('AUTH: Login Failed: ' + (err.response?.data?.detail || err.message));
        fs.writeFileSync('api_audit.txt', report.join('\n'));
        return;
    }

    const api = axios.create({
        baseURL: BASE_URL,
        headers: { Authorization: `Bearer ${tokens.access}` }
    });

    try {
        const items = await api.get('/api/inventory/items/');
        log(`INV: Get Items - OK (${items.data.length} items)`);

        const warehouses = await api.get('/api/inventory/warehouses/');
        log(`INV: Get Warehouses - OK (${warehouses.data.length} warehouses)`);

        const stock = await api.get('/api/inventory/stock/');
        log(`INV: Get Stock - OK (${stock.data.length} records)`);

        // Create Items
        const matRes = await api.post('/api/inventory/items/', { name: "Audit Material " + Date.now(), unit: "kg", category: "raw_material" });
        log('INV: Create Material - OK');

        const prodRes = await api.post('/api/inventory/items/', { name: "Audit Product " + Date.now(), unit: "bottle", category: "finished_good" });
        log('INV: Create Product - OK');

        // Create Warehouse
        const whRes = await api.post('/api/inventory/warehouses/', { name: "Audit WH " + Date.now(), location: "Audit Sector" });
        log('INV: Create Warehouse - OK');

        // Adjust Stock
        await api.post('/api/inventory/stock/adjust/', { item: matRes.data.id, warehouse: whRes.data.id, quantity: 500 });
        log('INV: Adjust Stock - OK');

        // Production Flow
        const recipeRes = await api.post('/api/production/recipes/', { product: prodRes.data.id });
        log('PROD: Create Recipe - OK');

        await api.post('/api/production/recipe-ingredients/', { recipe: recipeRes.data.id, item: matRes.data.id, quantity: 5 });
        log('PROD: Add Ingredients - OK');

        const orderRes = await api.post('/api/production/production-orders/', { recipe: recipeRes.data.id, quantity: 50, warehouse: whRes.data.id });
        log('PROD: Create Production Order - OK');

        await api.post(`/api/production/production-orders/${orderRes.data.id}/complete/`);
        log('PROD: Complete Production Order - OK');

        log('--- ALL APIs WORKING CORRECTLY ---');
    } catch (err) {
        log('TEST FAILED: ' + (err.response?.data?.detail || err.response?.data || err.message));
    }

    fs.writeFileSync('api_audit.txt', report.join('\n'));
}

testAPIs();
