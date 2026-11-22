
/**
 * API Integration Test — SAP RAP Supplier Integration Hub
 * Tests: POST → GET → PATCH → GET → DELETE → GET
 * Backend: Real SAP RAP OData V4 (no mocks)
 */

import test from "node:test";
import assert from "node:assert/strict";

const ROOT = process.env.SAP_ODATA_SERVICE_ROOT;
const TOKEN = process.env.SAP_ACCESS_TOKEN;

test("SAP RAP — Purchase Order CRUD", async (t) => {

    assert.ok(ROOT?.endsWith("/"), "Service URL required (ending with /)");
    assert.ok(TOKEN, "Access token required");

    const auth = {
        Authorization: `Bearer ${TOKEN}`,
        Accept: "application/json"
    };

    // 1. CSRF token
    const tokenRes = await fetch(`${ROOT}PurchaseOrders`, {
        headers: { ...auth, "X-CSRF-Token": "fetch" }
    });

    assert.equal(tokenRes.status, 200);
    const csrf = tokenRes.headers.get("X-CSRF-Token");
    assert.ok(csrf, "CSRF token received");

    const cookies = tokenRes.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
    const writeHeaders = {
        ...auth,
        "X-CSRF-Token": csrf,
        ...(cookies && { Cookie: cookies })
    };

    // 2. Test order
    const id = "9" + String(Date.now() % 1e9).padStart(9, "0");
    const url = `${ROOT}PurchaseOrders('${id}')`;
    let created = false;

    try {
        // 3. POST — Create
        const post = await fetch(`${ROOT}PurchaseOrders`, {
            method: "POST",
            headers: { ...writeHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({
                OrderId: id,
                Supplier: "SUPPLIER_A",
                Material: "MAT-100",
                Quantity: 2,
                DeliveryDate: new Date().toISOString().slice(0, 10)
            })
        });

        created = post.ok;
        if (!post.ok) throw new Error(`POST ${post.status}: ${await post.text()}`);
        assert.equal(post.status, 201);

        const order = await post.json();
        assert.equal(order.OrderId, id);
        assert.equal(order.IntegrationStatus, "NEW");
        t.diagnostic("✔ POST: Order created, RAP status = NEW");

        // 4. GET — Verify persistence
        const get = await fetch(url, { headers: auth });
        assert.equal(get.status, 200);

        const persisted = await get.json();
        assert.equal(persisted.OrderId, id);
        assert.equal(persisted.Quantity, 2);
        assert.equal(persisted.IntegrationStatus, "NEW");
        t.diagnostic("✔ GET: Persisted order verified");

        // 5. PATCH — Update Material
        const patch = await fetch(url, {
            method: "PATCH",
            headers: { ...writeHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({ Material: "MAT-200" })
        });

        if (!patch.ok) throw new Error(`PATCH ${patch.status}: ${await patch.text()}`);
        assert.ok([200, 204].includes(patch.status));
        t.diagnostic("✔ PATCH: Material updated");

        // 6. GET — Verify update
        const updatedRes = await fetch(url, { headers: auth });
        assert.equal(updatedRes.status, 200);

        const updated = await updatedRes.json();
        assert.equal(updated.Material, "MAT-200");
        assert.equal(updated.Quantity, 2);
        t.diagnostic("✔ GET: Update verified, Quantity unchanged");

    } finally {
        // 7. DELETE — Cleanup even if an assertion fails
        if (created) {
            const del = await fetch(url, {
                method: "DELETE",
                headers: writeHeaders
            });

            if (!del.ok) throw new Error(`DELETE ${del.status}: ${await del.text()}`);
            assert.equal(del.status, 204);
            t.diagnostic("✔ DELETE: Test order removed");

            // 8. GET — Verify deletion
            const verify = await fetch(url, { headers: auth });
            assert.equal(verify.status, 404);
            t.diagnostic("✔ GET: Deletion verified");
        }
    }
});
