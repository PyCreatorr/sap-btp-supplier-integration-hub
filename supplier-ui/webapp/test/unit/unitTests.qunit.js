QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
    "use strict";

    sap.ui.require([
        "com/ztp/supplier/supplierintegrationui/test/unit/CsrfToken.qunit",
        "com/ztp/supplier/supplierintegrationui/test/unit/PurchaseOrderApi.qunit"
    ], function () {
        QUnit.start();
    }, function (oError) {
        console.error("Cannot load QUnit tests:", oError);
    });
});