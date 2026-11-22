package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonOutput;


def Message processData(Message message) {


    String orderId = message.getProperty("orderId")?.toString()?.trim();
    String status = message.getProperty("status")?.toString()?.trim();

    if (!orderId) throw new IllegalStateException("orderId is missing");
    if (!status) throw new IllegalStateException("status is missing");

    def patchBody = [
        IntegrationStatus : status
    ]

    message.setHeader("Content-Type", "application/json");
    message.setHeader("Accept", "application/json");
    message.setHeader("SAP_ApplicationID", orderId);

    message.setBody(JsonOutput.toJson(patchBody));

    return message;
}