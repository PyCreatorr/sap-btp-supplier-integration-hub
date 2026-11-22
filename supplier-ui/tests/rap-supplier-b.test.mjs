/**
 * Test Type: End-to-End API Integration Test
 * Project: Supplier Integration Hub
 *
 * Scenario: Supplier B successful dispatch
 * RAP → Proxy → Integration Suite → Supplier A → RAP
 *
 * Mocking: Real RAP and Integration Suite;
 *          Supplier B is the project's mock supplier API.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";

const ROOT = process.env.SAP_ODATA_SERVICE_ROOT;
const TOKEN = process.env.SAP_ACCESS_TOKEN;
const DISPATCH_URL = process.env.DISPATCH_URL ?? "http://127.0.0.1:3001/api/dispatch";

test("Supplier A - End-to-End Dispatch", async (t) =>{

    assert.ok(ROOT?.endsWith("/"), "Sap service URL required");
    assert.ok(TOKEN, "Sap access token required");

    const auth = {
        Authorization: `Bearer ${TOKEN}`,
        Accept: "application/json"
    };

    // 1. Get CSRF token
    const tokenRes = await fetch(`${ROOT}PurchaseOrders`, {
        headers: {...auth, "X-CSRF-Token": "fetch" }
    });

    assert.equal(tokenRes.status, 200);

    const csrf = tokenRes.headers.get("X-CSRF-Token");

    assert.ok(csrf, "CSRF token is missing");

    const cookies = tokenRes.headers.getSetCookie()
        .map(c => c.split(";")[0]).join("; ");

    const writeHeaders = {
        ...auth,
        "X-CSRF-Token": csrf,
        ...(cookies && { Cookie: cookies })
    };

    // 2. Prepare test order
    const id = "9" + String(Date.now() %1e9).padStart(0, "0");
    const url = `${ROOT}PurchaseOrders('${id}')`;
    let created = false;
    const orderData = {
        "OrderId": id,
        "Supplier": "SUPPLIER_B",
        "Material": "MAT-200",
        "Quantity": 50,
        "DeliveryDate": new Date().toISOString().slice(0, 10)
    };

    try {
        // 3. POST - Create order in RAP
        const post = await fetch(`${ROOT}PurchaseOrders`,{
            method: "POST", 
            headers: {
                ...writeHeaders, "Content-Type": "application/json"                
            },
            body: JSON.stringify(orderData)
        });

        console.log("POST URL:", post.url);
        console.log("POST status:", post.status);
        console.log("Redirected:", post.redirected);
        console.log("Allowed methods:", post.headers.get("Allow"));
        console.log("======================");
        console.log("JSON.stringify(orderData):", JSON.stringify(orderData));

        created = post.ok;

        if(!post.ok) throw new Error(`POST ${post.status}: ${await post.text()}`);

        assert.equal(post.status, 201);

        const createdOrder = await post.json();
        assert.ok(createdOrder.IntegrationStatus, "NEW");

        t.diagnostic(`✔ RAP order ${id} created (NEW)`);

        // 4. Dispatch through local proxy

        const dispatch = await fetch(
            DISPATCH_URL,{
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ orderIds: [id] })
            }
        );

        console.log("======================");
        console.log("JSON.stringify({ orderIds: [id] }):", JSON.stringify({ orderIds: [id] }));

        if(!dispatch.ok) throw new Error(`Dispatch ${dispatch.status}: ${await dispatch.text()}`);

        t.diagnostic("✔ Dispatch request accepted by proxy");

        // 5. Poll RAP until Supplier B processing completes
        let updatedOrder;

        for (let i = 0; i < 30; i++) {
            const response = await fetch(url, { headers: auth });

            if (!response.ok)
                throw new Error(
                    `GET ${response.status}: ${await response.text()}`
                );

            updatedOrder = await response.json();

            if (updatedOrder.IntegrationStatus === "ACCEPTED")
                break;

            await sleep(5000);
        }

        // 6. Verify Supplier B result in RAP
        assert.equal(updatedOrder.IntegrationStatus, "ACCEPTED", `Final status: ${updatedOrder.IntegrationStatus}`);
        assert.equal(updatedOrder.Supplier, "SUPPLIER_B");
        assert.equal(updatedOrder.Material, "MAT-200");

        assert.ok(updatedOrder.SupplierOrderId, "Supplier Order Id recieved");

        assert.ok(updatedOrder.ConfirmedDeliveryDate, "Confirmed delivery date received");

        t.diagnostic("✔ Supplier B status: ACCEPTED");
        t.diagnostic(
            `✔ Supplier Order ID: ${updatedOrder.SupplierOrderId}`
        );
        t.diagnostic(
            `✔ Confirmed delivery: ${updatedOrder.ConfirmedDeliveryDate}`
        );




    } finally {

        // 7. DELETE - Cleanup temporary order

        if(created) {
            const del = await fetch(url, {
                method: "DELETE",
                headers: writeHeaders
            });

            if(!del.ok) throw new Error(`DELETE ${del.status}: ${await del.text()}\nOrder ID: ${id}`);

            assert.equal(del.status, 204);
            t.diagnostic("✔ Test order deleted");

            const verify = await fetch(url,{ headers: auth });
            assert.equal(verify.status, 404);

            t.diagnostic("✔ Cleanup verified");


        }

    }

    


});
