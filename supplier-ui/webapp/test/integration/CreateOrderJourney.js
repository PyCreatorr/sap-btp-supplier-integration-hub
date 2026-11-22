
sap.ui.define([
    "sap/ui/test/opaQunit",
    "sap/ui/test/Opa5",
    "sap/ui/test/actions/Press",
    "sap/ui/test/matchers/PropertyStrictEquals",
    "sap/ui/test/actions/EnterText",
    "./pages/JourneyRunner"
], function (opaTest, Opa5, Press, PropertyStrictEquals, EnterText, runner) {
    "use strict";

    function journey() {

        QUnit.module("Create Purchase Order Journey");

        let oCreateDialog;

        opaTest("Open and close Create Order dialog", function (Given, When, Then) {

            // GIVEN: Start the Fiori application
            Given.iStartMyApp();

            // WHEN: Click Create Order
            When.waitFor({
                controlType: "sap.m.Button",
                // matchers: new PropertyStrictEquals({
                //     name: "text",
                //     value: "Create Order"
                // }),
                id: /createOrder/,
                actions: new Press(),
                errorMessage: "Create Order button not found"
            });

            // THEN: Verify dialog is open
            Then.waitFor({
                controlType: "sap.m.Dialog",
                searchOpenDialogs: true,
                matchers: new PropertyStrictEquals({
                    name: "title",
                    value: "Create New Purchase Order"
                }),
                success: function (aDialogs) {
                    oCreateDialog = aDialogs[0];
                    Opa5.assert.ok(
                        oCreateDialog.isOpen(),
                        "Create Order dialog is open"
                    );
                },
                errorMessage: "Create Order dialog not found"
            });

            // WHEN: Enter Order Id
            When.waitFor({
                id: "createOrderIdInput",
                controlType: "sap.m.Input",
                searchOpenDialogs: true,
                actions: new EnterText({ text: "450000005" }),
                errorMessage: "Order Id input field not found"

            });

            // THEN: Verify input value
            Then.waitFor({
                id: "createOrderIdInput",
                controlType: "sap.m.Input",
                searchOpenDialogs: true,
                success: function (oInput) {
                    Opa5.assert.strictEqual(
                        oInput.getValue(),
                        "450000005",
                        "Order Id input value is correct"
                    );
                },
                errorMessage: "Order Id input field not found"
            });

            //When: Enter Material
            When.waitFor({
                id: "createMaterialInput",
                controlType: "sap.m.Input",
                searchOpenDialogs: true,
                actions: new EnterText({ text: "MAT-100"}),
                errorMessage: "Material input field not found"
            });

            //THEN: Verify input value
            Then.waitFor({
                id: "createMaterialInput",
                controlType: "sap.m.Input",
                searchOpenDialogs: true,
                success: function (oInput) {
                    Opa5.assert.strictEqual(
                        oInput.getValue(),
                        "MAT-100",
                        "Material input value is correct"
                    )
                },
                errorMessage: "Material input field not found"
            });

            // WHEN: Enter Quantity checking for numeric input
            When.waitFor({
                id: "createQuantityInput",
                searchOpenDialogs: true,
                controlType: "sap.m.Input",
                actions: new EnterText({ text: "100" }),
                success: function (oInput){
                    Opa5.assert.strictEqual(
                        Number(oInput.getValue()),
                        100,
                        "Quantity input value is correct"
                    )
                },
                errorMessage: "Quantity input field not found"
            
            });

            // WHEN: Enter Supplier
            When.waitFor({
                id: "createSupplierInput",
                searchOpenDialogs: true,
                controlType: "sap.m.Input",
                actions: new EnterText({ text: "SUPPLIER_A" }),
                success: function (oInput) {
                    Opa5.assert.strictEqual(
                        oInput.getValue(),
                        "SUPPLIER_A",
                        "Supplier input value is correct"
                    )
                },
                errorMessage: "Supplier input field not found"
            });

            // WHEN: Enter Delivery Date
            When.waitFor({
                id: "createDeliveryDateInput",
                searchOpenDialogs: true,
                controlType: "sap.m.DatePicker",
                actions: new EnterText({ 
                    text: "2026-01-01",
                    clearTextFirst: true,
                    pressEnterKey: true
                }),
                success: function (oDatePicker){
                    Opa5.assert.strictEqual(
                        oDatePicker.getValue(),
                        "2026-01-01",
                        "Delivery Date input value is correct"
                    )
                },
                errorMessage: "Delivery Date input field not found"
            });

            // WHEN: Submit the new Purchase Order
            When.waitFor({
                id: "createOrderSubmitButton",
                searchOpenDialogs: true,
                controlType: "sap.m.Button",
                actions: new Press(),
                errorMessage: "Submit button not found"
            })


            // WHEN: Click Cancel
            // When.waitFor({
            //     controlType: "sap.m.Button",
            //     searchOpenDialogs: true,
            //     // matchers: new PropertyStrictEquals({
            //     //     name: "text",
            //     //     value: "Cancel"
            //     // }),
            //     id: "cancelOrderButton",
            //     actions: new Press(),
            //     errorMessage: "Cancel button not found"
            // });

            

            // THEN: Verify dialog is closed
            Then.waitFor({
                check: function () {
                    return oCreateDialog && !oCreateDialog.isOpen();
                },
                success: function () {
                    Opa5.assert.ok(true, "Create Order dialog is closed");
                },
                errorMessage: "Create Order dialog did not close"
            });
        });

        opaTest("Teardown", function (Given) {
            Given.iTearDownMyApp();
        });
    }

    runner.run([journey]);
});
