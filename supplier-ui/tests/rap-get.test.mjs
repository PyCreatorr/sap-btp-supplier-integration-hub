
/**
 * Test Type: API Integration Test
 * Project: Supplier Integration Hub
 * Framework: Node.js built-in Test Runner
 *
 * Purpose:
 * Verify communication with the real SAP RAP OData V4 service.
 *
 * Test scenario:
 * 1. Send GET request to /PurchaseOrders
 * 2. Verify HTTP 200 OK
 * 3. Verify the OData response contains a value array
 *
 * Backend: SAP ABAP RAP
 * Mocking: None - uses real HTTP requests
 */


import test from "node:test";
import assert from "node:assert/strict";

const SERVICE_ROOT = process.env.SAP_ODATA_SERVICE_ROOT;
const ACCESS_TOKEN = process.env.SAP_ACCESS_TOKEN;

test("GET PurchaseOrders from real SAP RAP", async function () {

    // 1. Verify our test configuration
    assert.ok(SERVICE_ROOT, "Service URL is configured");
    assert.ok(ACCESS_TOKEN, "Access token is configured");

    // 2. Execute a real HTTP request
    const response = await fetch(
        `${SERVICE_ROOT}PurchaseOrders?$top=1`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${ACCESS_TOKEN}`,
                "Accept": "application/json"
            }
        }
    );

    // 3. Check HTTP status
    assert.equal(
        response.status,
        200,
        "GET request succeeded"
    );

    // 4. Parse real SAP response
    const data = await response.json();

    // 5. Verify the OData response structure
    assert.ok(
        Array.isArray(data.value),
        "Response contains an array of purchase orders"
    );

    console.log("PurchaseOrders:", data.value);
});


