package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonSlurper;
import groovy.json.JsonOutput;
import java.io.Reader;

def Message processData(Message message) {

    String accessToken =
        message.getProperty("abapAccessToken")

    if (!accessToken) {
        throw new IllegalStateException(
            "Property abapAccessToken is missing"
        )
    }

    String csrfToken =
        message.getProperty("abapCsrfToken")

    if (!csrfToken) {
        throw new IllegalStateException(
            "Property abapCsrfToken is missing"
        )
    }

    // Read normalized supplier response
    Reader body = message.getBody(java.io.Reader)
    def supplierResponse = new JsonSlurper().parse(body)

    def patchBody = [
        IntegrationStatus     : supplierResponse.status,
        SupplierOrderId       : supplierResponse.supplierOrderId,
        ConfirmedDeliveryDate : supplierResponse.confirmedDeliveryDate
    ]

    // Set orderId as the property, to use in the URL as .../PurchaseOrders('${property.orderId}')
    message.setProperty("orderId", supplierResponse.supplierOrderId);

    message.setHeader("Authorization", "Bearer " + accessToken);

    message.setHeader("X-CSRF-Token", csrfToken);

    message.setHeader("Content-Type","application/json");

    message.setHeader("Accept","application/json");

    message.setBody(
        JsonOutput.toJson(patchBody)
    )

    return message;
}