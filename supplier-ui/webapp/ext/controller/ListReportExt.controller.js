
sap.ui.define([
    "sap/ui/core/mvc/ControllerExtension"
], function (ControllerExtension) {
    "use strict";

    console.log("STEP 1: ListReportExt module loaded");

    return ControllerExtension.extend(
        "com.ztp.supplier.supplierintegrationui.ext.controller.ListReportExt",
        {
            override: {

            onInit: function () {

                const oExtensionAPI = this.base.getExtensionAPI();
                const oView = this.base.getView();
                const oAppComponent = this.base.getAppComponent();
                 const oModel = this.base.getAppComponent().getModel();

                console.log(
                    "Model via ExtensionAPI:",
                    oExtensionAPI.getModel()
                );

                console.log(
                    "Model via View:",
                    oView.getModel()
                );

                console.log(
                    "Model via AppComponent:",
                    oAppComponent.getModel()
                );

                console.log("OData Model:", oModel);

                console.log(
                    "Model type:",
                    oModel.getMetadata().getName()
                );

                console.log(
                    "Service URL:",
                    oModel.getServiceUrl()
                );

                // Debugging only
                window.oModel = oAppComponent.getModel();
            }

            }
        }
    );
});
