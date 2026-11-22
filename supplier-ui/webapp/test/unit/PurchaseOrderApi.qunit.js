sap.ui.define([
    "com/ztp/supplier/supplierintegrationui/util/PurchaseOrderApi",
], function (PurchaseOrderApi) { "use strict";


        QUnit.module("Purchase Order API Tests");

        QUnit.test("Sends correct POST request", async function (assert) {

            const oOrder = {
                OrderId: "450000008",
                Material: "MAT-100",
                Quantity: 10,
                Supplier: "SUPPLIER_A",
                DeliveryDate: "2026-06-30",
                IntegrationStatus: "NEW"

            };



            // Simulate a successful SAP response
            const fakeFetch = async function (url, options) {
             
            // TEST 1: Did createOrder() use POST?
            
            assert.strictEqual(
                options.method,
                "POST",
                "HTTP Method is POST"
            );

            // TEST 2: Did createOrder() send the correct data?
            assert.deepEqual( 
                JSON.parse(options.body).DeliveryDate,
                "2026-06-30",
                "Delivery Date is correct"
            );

            // Chek the url
            assert.strictEqual(
                url,
                "/test/service/PurchaseOrders",
                "URL is correct"
            )


            // Simulate a successful SAP response
            return {
                ok: true,
                status: 201,
                json: async function () {
                    return { OrderId: "450000008", Material: "MAT-100" };
                }
            };
        };

        // Execute our REAL application function
        const result = await PurchaseOrderApi.createOrder(
            "/test/service/",
            oOrder,
            "test-csrf-token",
            fakeFetch
        );

        });
        




    });