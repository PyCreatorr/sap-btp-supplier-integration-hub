sap.ui.define([], function () { "use strict";
    return {
        createOrder: async function (sServiceRoot, oOrder, sCsrfToken, fnFetch = fetch) {

                // 1. Send POST request with the provided CSRF token
                const response = await fnFetch(`${sServiceRoot}PurchaseOrders`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "X-CSRF-Token": sCsrfToken,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(oOrder)
                });

                // 2. Check HTTP response
                if (!response.ok) {
                    const errorBody = await response.text();

                    throw new Error(
                        `Create Order failed: ${response.status}\n${errorBody}`
                    );
                }
                
                // 3. Parse the returned JSON
                const createdOrder = await response.json();
                
                // 4. Return the created purchase order
                return createdOrder;
        }
    };

});