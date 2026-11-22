// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.it.script.v2.api.Message;
import groovy.json.JsonOutput;

def Message processData(Message message) {

        String accessToken =
        message.getProperty("abapAccessToken")

    if (!accessToken) {
        throw new IllegalStateException(
            "Property abapAccessToken is missing"
        )
    }

    message.setHeader("Authorization", "Bearer " + accessToken);
    
    String csrfToken = message.getProperty("abapCsrfToken");
    
    if (!csrfToken) {
        throw new IllegalStateException(
            "Property csrfToken is missing"
        )
    }
    
    // Set X-CSRF-Token
    message.setHeader("X-CSRF-Token", csrfToken);

    message.setHeader(
        "Content-Type",
        "application/json"
    )

    message.setHeader(
        "Accept",
        "application/json"
    )
    
    def body = [
        IntegrationStatus      : "ACCEPTED",
        SupplierOrderId        : "TEST-002",
        ConfirmedDeliveryDate  : "2026-09-17"
    ];
    
    message.setBody(JsonOutput.toJson(body));

    return message;
}