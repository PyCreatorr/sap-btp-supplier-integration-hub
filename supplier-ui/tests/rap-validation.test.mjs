/**
 * Test Type: API Integration Test
 * Project: Supplier Integration Hub
 *
 * Purpose:
 * Verify the RAP validateQuantity business validation.
 *
 * Expected:
 * POST with Quantity = 0
 * -> HTTP 400 Bad Request
 * -> Error code ZTP_ORDER/001
 *
 * Mocking: None - real SAP RAP backend
 */

import test from "node:test";
import assert from "node:assert/strict";

const SERVICE_ROOT = process.env.SAP_ODATA_SERVICE_ROOT;
const ACCESS_TOKEN = process.env.SAP_ACCESS_TOKEN;

test("RAP rejects purchase order with Quantity = 0", async function () {

        assert.ok(SERVICE_ROOT, "Service URL is configured");
        assert.ok(ACCESS_TOKEN, "Access token is configured");

    // 1. Fetch CSRF token
    const tokenResponse = await fetch(
        `${SERVICE_ROOT}PurchaseOrders`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${ACCESS_TOKEN}`,
                "X-CSRF-Token": "fetch",
                "Accept": "application/json"
            }
        }
    );

    assert.ok(
        tokenResponse.status, 
        200, 
        "CSRF token fetch succeeded"
    );

    console.log("CSRF token fetch succeeded"); 

    const csrfToken = tokenResponse.headers.get("X-CSRF-Token");

    // Preserve the SAP session cookies
    const cookies = (tokenResponse.headers.getSetCookie?.() ?? []).map(cookie => cookie.split(";")[0]).join("; ");

    // STEP 2: Prepare purchase order
    // Generate a 10-character ID to reduce duplicate keys
    const orderId = "9" + String(Date.now() % 1_000_000_000).padStart(9, "0");

    const oOrder = {
        OrderId: orderId,
        Supplier: "SUPPLIER_A",
        Material: "MAT-100",
        Quantity: 0,
        DeliveryDate: new Date().toISOString().split("T")[0], // YYYY-MM-DD
    };

    // STEP 3: Send POST request to create purchase order
    const response = await fetch(
        `${SERVICE_ROOT}PurchaseOrders`,
        {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${ACCESS_TOKEN}`,
                "X-CSRF-Token": csrfToken,
                "Content-Type": "application/json",
                "Accept": "application/json",
                ...(cookies ? { "Cookie": cookies } : {})
             },
             body: JSON.stringify(oOrder)
        }
    );

    // STEP 4: Read the backend response
    const responseBody = await response.text();

   // We expect HTTP 400
   assert.equal(
    response.status,
    400,
    `Invalid quantity rejected (HTTP 400). Response: ${responseBody}`
   );

    console.log("✔ Invalid quantity rejected (HTTP 400)");

    // STEP 5: Verify the RAP validation error code
    const errorData = JSON.parse(responseBody);

    assert.equal(
        errorData.error.code,
        "ZTP_ORDER/001",
        "Correct RAP validation error returned"
    );

    console.log("✔ RAP validation error ZTP_ORDER/001 verified");

    // STEP 6: Verify that the invalid order does not exist
    const getResponse = await fetch(
        `${SERVICE_ROOT}PurchaseOrders('${orderId}')`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${ACCESS_TOKEN}`,
                "Accept": "application/json"
            }
        }
    );

    assert.equal(
        getResponse.status,
        404,
        "Invalid order was not persisted"
    );

    console.log("✔ Invalid purchase order does not exist");

});