sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"com/ztp/supplier/supplierintegrationui/test/integration/pages/PurchaseOrdersList.gen",
	"com/ztp/supplier/supplierintegrationui/test/integration/pages/PurchaseOrdersObjectPage.gen"
], function (JourneyRunner, PurchaseOrdersListGenerated, PurchaseOrdersObjectPageGenerated) {
    'use strict';

    const runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('com/ztp/supplier/supplierintegrationui') + '/test/flpSandbox.html#comztpsuppliersupplierintegrat-tile',
        pages: {
			onThePurchaseOrdersListGenerated: PurchaseOrdersListGenerated,
			onThePurchaseOrdersObjectPageGenerated: PurchaseOrdersObjectPageGenerated
        },
        async: true
    });

    return runner;
});

