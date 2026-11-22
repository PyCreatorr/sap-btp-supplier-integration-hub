const SERVICE_ROOT = "/sap/opu/odata4/sap/zui_tp_supplier_o4/srvd/sap/zapi_tp_supplier/0001/";

// async function getCsrfToken() {
//                     // 1. Get CSRF token from RAP service
//                     const tokenResponse = await fetch(
//                         SERVICE_ROOT,
//                         {
//                             method: "GET",
//                             credentials: "include",
//                             headers: {
//                                 "x-csrf-token": "fetch"
//                             }
//                         }
//                     );

//                     if (!tokenResponse.ok) {
//                         throw new Error(
//                             `Could not fetch CSRF token: ${tokenResponse.status}`
//                         );
//                     }
                    
//                     const csrfToken =
//                         tokenResponse.headers.get("X-CSRF-Token");

//                     if (!csrfToken) {
//                         throw new Error("CSRF token is missing");
//                     }

//                     return csrfToken;
//                 };


sap.ui.define(
    [
        "sap/m/MessageToast",
        "sap/m/MessageBox",
        "sap/m/Dialog",
        "sap/m/Input",
        "sap/m/Label",
        "sap/m/Button",
        "sap/m/VBox",
        "sap/m/DatePicker",
        "com/ztp/supplier/supplierintegrationui/util/CsrfToken",
        "com/ztp/supplier/supplierintegrationui/util/PurchaseOrderApi"
    ],
    function (MessageToast, MessageBox, Dialog, Input, Label, Button, VBox, DatePicker, CsrfToken, PurchaseOrderApi) {
        "use strict";

        return {

            isDispatchEnabled: function (oContext, aSelectedContexts) {
                    console.log("aSelectedContexts:", aSelectedContexts);

                    console.log(
                        "Selected rows:",
                        aSelectedContexts.map(context => context.getObject())
                    );

                    console.log("oContext:", oContext);

                    // window.oContext = oContext;
                    // window.selectedContexts = aSelectedContexts;

                return Array.isArray(aSelectedContexts) && aSelectedContexts.length > 0;
            },

            onDispatch: async function (oContext, aSelectedContexts) {

                try {

                    const orderIds = aSelectedContexts
                        .map(context => context.getProperty("OrderId"))
                        .filter(Boolean);

                    if(orderIds.length === 0) {
                        MessageBox.warning("Please select at least one purchase order.");
                        return;
                    }

                    console.log("Selected Order IDs:", orderIds);

                    const response = await fetch(
                        "http://127.0.0.1:3001/api/dispatch",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({ orderIds })
                        }
                    );

                    const body = await response.text();

                    if (!response.ok) {
                        throw new Error(
                            `Dispatch failed: ${response.status} ${response.statusText}\n${body}`
                        );
                    }

                    console.log(
                        "Integration Suite response:",
                        body
                    );

                    MessageToast.show(
                    `${orderIds.length} order(s) dispatched`
                    );

                    // Supplier B is asynchronous because of JMS
                    await new Promise(resolve =>
                        setTimeout(resolve, 5000)
                    );

                    // Reload Fiori -> new GET to RAP
                    window.location.reload();

                } catch (error) {

                    console.error(
                        "Dispatch failed:",
                        error
                    );

                    MessageBox.error(
                        `Dispatch failed:\n${error.message}`
                    );
                }
            },

            onResetDemo: async function (oContext, aSelectedContexts) {
                try {

                    const csrfToken = await CsrfToken.getCsrfToken(SERVICE_ROOT);

                    // 2. Call RAP static action
                    const response = await fetch(
                        `${SERVICE_ROOT}PurchaseOrders/SAP__self.resetDemo`,
                        {
                            method: "POST",
                            headers: {
                                "X-CSRF-Token": csrfToken
                            }
                        }
                    );

                    if (!response.ok) {
                        const body = await response.text();

                        throw new Error(
                            `Reset failed: ${response.status} ${response.statusText}\n${body}`
                        );
                    }


                    MessageToast.show(
                        "Demo reset successfully"
                    );


                    // 3. Reload PurchaseOrders
                    window.location.reload();

                    
                } catch (error) {
                    console.error(
                        "Reset demo failed:",
                        error
                    );
                    MessageBox.error(
                        `Reset demo failed:\n${error.message}`
                    );
                }
                
            },

            onChangeMaterial: async function (oContext, aSelectedContexts) {
                try {

                    const orderId =
                        aSelectedContexts[0].getProperty("OrderId");


                    if(orderId.length === 0) {
                        MessageBox.warning("Please select at least one purchase order.");
                        return;
                    }

                        console.log("Selected OrderId:", orderId);

                    const csrfToken = await CsrfToken.getCsrfToken(SERVICE_ROOT);

                    // 2. Call RAP action changeMaterial for each selected order
                    const response = await fetch(
                        `${SERVICE_ROOT}/PurchaseOrders(${orderId})/SAP__self.changeMaterial`,
                        {
                            method: "POST",
                            headers: {
                                "X-CSRF-Token": csrfToken
                            }
                        }
                    );

                    if (!response.ok) {
                        const body = await response.text();

                        throw new Error(
                            `Change material failed: ${response.status} ${response.statusText}\n${body}`
                        );
                    }


                    MessageToast.show(
                        "Demo reset successfully"
                    );


                    // 3. Reload PurchaseOrders
                    window.location.reload();

                    
                } catch (error) {
                    console.error(
                        "Reset demo failed:",
                        error
                    );
                    MessageBox.error(
                        `Reset demo failed:\n${error.message}`
                    );
                }
                
            },

            onEditOrder: function (oContext, aSelectedContexts) {

                if (!aSelectedContexts || aSelectedContexts.length !== 1) {
                    MessageBox.warning(
                        "Please select exactly one purchase order."
                    );
                    return;
                }

                const selectedContext = aSelectedContexts[0];

                const orderId = selectedContext.getProperty("OrderId");

                const materialInput = new Input({ 
                    value: selectedContext.getProperty("Material")
                });

                const quantityInput = new Input({
                    value: selectedContext.getProperty("Quantity"),
                    type: "Number"
                });

                const supplierInput = new Input({
                    value: selectedContext.getProperty("Supplier")
                });

                const deliveryDateInput = new DatePicker({
                    value: selectedContext.getProperty("DeliveryDate"),
                    displayFormat: "yyyy-MM-dd",
                    valueFormat: "yyyy-MM-dd"
                });
                const dialog = new Dialog({

                    title: `Edit Purchase Order ${orderId}`,
                    contentWidth: "30rem",

                    content: new VBox({
                        items: [
                            new Label({ text: "Material" }),
                            materialInput,

                            new Label({ text: "Quantity" }),
                            quantityInput,

                            new Label({ text: "Supplier" }),
                            supplierInput,

                            new Label({ text: "Delivery Date" }),
                            deliveryDateInput
                        ]
                    }).addStyleClass("sapUiSmallMargin"),

                    beginButton: new Button({
                        text: "Save",

                        press: async function () {

                            try {

                                const newMaterial = materialInput.getValue().trim();
                                const newQuantity = Number(quantityInput.getValue());
                                const newSupplier = supplierInput.getValue().trim();
                                const newDeliveryDate = deliveryDateInput.getValue();


                                const csrfToken = await CsrfToken.getCsrfToken(SERVICE_ROOT);


                                const response = await fetch(
                                    `${SERVICE_ROOT}PurchaseOrders('${orderId}')`,
                                    {
                                        method: "PATCH",

                                        credentials: "include",

                                        headers: {
                                            "X-CSRF-Token": csrfToken,
                                            "Content-Type": "application/json"
                                        },

                                        body: JSON.stringify({
                                            Material: newMaterial,
                                            Quantity: newQuantity,
                                            Supplier: newSupplier,
                                            DeliveryDate: newDeliveryDate
                                        })
                                    }
                                );


                                if (!response.ok) {

                                    const body = await response.text();

                                    throw new Error(
                                        `Update failed: ${response.status} ${response.statusText}\n${body}`
                                    );
                                }


                                dialog.close();

                                MessageToast.show(`Order ${orderId} updated successfully`);

                                window.location.reload();


                            } catch (error) {

                                console.error(
                                    "Edit order failed:",
                                    error
                                );

                                MessageBox.error(
                                    `Edit order failed:\n${error.message}`
                                );
                            }
                        }
                    }),

                    endButton: new Button({
                        text: "Cancel",

                        press: function () {
                            dialog.close();
                        }
                    }),

                    afterClose: function () {
                        dialog.destroy();
                    }
                });


                dialog.open();
            },

            onCreateOrderFetch: function (oContext, aSelectedContexts) {
                const oModel = this.getModel();
                console.log("oModel:", oModel);
                console.log("this:", this);
                console.log("aSelectedContexts:", aSelectedContexts);

                const orderIdInput = new Input("createOrderIdInput", { placeholder: "Order ID", value: "450000005", width: "100%" });
                const materialInput = new Input("createMaterialInput", { placeholder: "Material", value: "MAT-100", width: "100%" });
                const quantityInput = new Input("createQuantityInput", { placeholder: "Quantity", type: "Number", value: 100, width: "100%" });
                const supplierInput = new Input("createSupplierInput", { placeholder: "Supplier", value: "SUPPLIER_A", width: "100%" });
                const deliveryDateInput = new DatePicker("createDeliveryDateInput", {
                    placeholder: "Delivery Date",
                    width: "100%",
                    displayFormat: "yyyy-MM-dd",
                    valueFormat: "yyyy-MM-dd",
                    dateValue: new Date()
                });

                let oListBinding = null;

                const dialog = new Dialog({
                    title: "Create New Purchase Order",
                    contentWidth: "30rem",
                    content: new VBox({
                        items: [
                            new Label({ text: "Order ID" }),
                            orderIdInput,
                            new Label({ text: "Material" }),
                            materialInput,
                            new Label({ text: "Quantity" }),
                            quantityInput,
                            new Label({ text: "Supplier" }),
                            supplierInput,
                            new Label({ text: "Delivery Date" }),
                            deliveryDateInput
                        ]
                    }).addStyleClass("sapUiSmallMargin"),

                    beginButton: new Button("createOrderSubmitButton", {
                        text: "Create",
                        press: async function () {
                            dialog.setBusy(true);
                            try {
                                const orderId = orderIdInput.getValue().trim();
                                const material = materialInput.getValue().trim();
                                const quantity = Number(quantityInput.getValue());
                                const supplier = supplierInput.getValue().trim();
                                const deliveryDate = deliveryDateInput.getValue();                                

                                if (!orderId || !material || !quantity || !supplier || !deliveryDate) {
                                    MessageBox.warning("Please fill in all fields.");
                                    return;
                                }

                                const csrfToken = await CsrfToken.getCsrfToken(`${SERVICE_ROOT}PurchaseOrders`);

                                const createdOrder = await PurchaseOrderApi.createOrder(
                                    SERVICE_ROOT,
                                    {
                                        OrderId: orderId,
                                        Material: material,
                                        Quantity: quantity,
                                        Supplier: supplier,
                                        DeliveryDate: deliveryDate,
                                        IntegrationStatus: "NEW"
                                    },
                                    csrfToken
                                );

                                console.log("Created Order:", createdOrder);
                                console.log("Returned Order ID:", createdOrder.OrderId);

                                MessageToast.show("Purchase Order created!");
                                dialog.setBusy(false);
                                dialog.close();
                                oModel.refresh();
                                
                            } catch (error) {
                                console.error("Create order failed:",error);
                                dialog.setBusy(false);
                                MessageBox.error(
                                    `Create order failed:\n${error.message}`
                                );
                            }                             
                        } 
                    }),
                    endButton: new Button("cancelOrderButton",{
                        text: "Cancel",
                        press: function () {
                            dialog.close();
                        }
                    }),
                    afterClose: function () {
                        dialog.destroy();
                    }
                });

                dialog.open(); 

            },

            onCreateOrder: function (oContext, aSelectedContexts) {
                const extensionAPI = this;
                const oModel = this.getModel();
                console.log("oModel:", oModel);
                console.log("this:", this);
                console.log("aSelectedContexts:", aSelectedContexts);

                console.log(
                    "Same OData model?",
                    oModel === window.oModel
                );

                const orderIdInput = new Input("createOrderIdInput",{ placeholder: "Order ID", value: "450000005", width: "100%" });
                const materialInput = new Input("createMaterialInput",{ placeholder: "Material", value: "MAT-100", width: "100%" });
                const quantityInput = new Input("createQuantityInput",{ placeholder: "Quantity", type: "Number", value: 100, width: "100%" });
                const supplierInput = new Input("createSupplierInput",{ placeholder: "Supplier", value: "SUPPLIER_A", width: "100%" });
                const deliveryDateInput = new DatePicker("createDeliveryDateInput",{
                    placeholder: "Delivery Date",
                    width: "100%",
                    displayFormat: "yyyy-MM-dd",
                    valueFormat: "yyyy-MM-dd",
                    dateValue: new Date()
                });

                let oListBinding = null;

                const dialog = new Dialog({
                    title: "Create New Purchase Order",
                    contentWidth: "30rem",
                    content: new VBox({
                        items: [
                            new Label({ text: "Order ID" }),
                            orderIdInput,
                            new Label({ text: "Material" }),
                            materialInput,
                            new Label({ text: "Quantity" }),
                            quantityInput,
                            new Label({ text: "Supplier" }),
                            supplierInput,
                            new Label({ text: "Delivery Date" }),
                            deliveryDateInput
                        ]
                    }).addStyleClass("sapUiSmallMargin"),

                    beginButton: new Button("createOrderSubmitButton",{
                        text: "Create",

                    press: function () {
                        try {
                            const orderId = orderIdInput.getValue().trim();
                            const material = materialInput.getValue().trim();
                            const quantity = Number(quantityInput.getValue());
                            const supplier = supplierInput.getValue().trim();
                            const deliveryDate = deliveryDateInput.getValue();

                            if (!orderId || !material || quantity <= 0 ||
                                !supplier || !deliveryDate) {
                                MessageBox.warning("Please fill in all fields correctly.");
                                return;
                            }

                            const oListBinding = oModel.bindList(
                                "/PurchaseOrders",
                                undefined,
                                undefined,
                                undefined,
                                { $$updateGroupId: "$direct" }
                            );

                            oListBinding.attachCreateCompleted(async function (oEvent) {
                                const bSuccess = oEvent.getParameter("success");

                                console.log("Create completed:", bSuccess);

                                dialog.setBusy(false);

                                if (bSuccess) {
                                    // POST has succeeded
                                    oListBinding.destroy();

                                    try {
                                        // Refresh the UI5 OData V4 model bindings
                                        oModel.refresh();

                                        dialog.close();
                                        MessageToast.show("Purchase Order created!");

                                        console.log("Model refresh triggered");
                                    } catch (error) {
                                        console.error("Refresh failed:", error);
                                        MessageBox.error(
                                            "Order created, but table refresh failed."
                                        );
                                    }

                                } else {
                                    // POST has failed
                                    MessageBox.error(
                                        "Create Order failed. Check the OData messages."
                                    );

                                    try {
                                        await oListBinding.resetChanges();
                                    } catch (error) {
                                        console.error("Reset failed:", error);
                                    }

                                    oListBinding.destroy();
                                }
                            });

                            dialog.setBusy(true);

                            // Start the create operation
                            oListBinding.create({
                                OrderId: orderId,
                                Material: material,
                                Quantity: quantity,
                                Supplier: supplier,
                                DeliveryDate: deliveryDate,
                                IntegrationStatus: "NEW"
                            });

                        } catch (error) {
                            dialog.setBusy(false);
                            console.error("Create order failed:", error);
                            MessageBox.error(error.message);
                        }
                    }

                    }),
                    endButton: new Button({
                        text: "Cancel",
                        press: function () {
                            dialog.close();
                        }
                    }),
                    afterClose: function () {
                        dialog.destroy();
                    }
                });

                dialog.open(); 

            }


        }
    }
);