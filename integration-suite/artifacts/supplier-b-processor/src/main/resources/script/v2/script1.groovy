// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.it.script.v2.api.Message;
import groovy.json.JsonSlurper;
import java.io.Reader;

def Message processData(Message message) {
    
    Reader body = message.getBody(java.io.Reader);
    def supplierResponse = new JsonSlurper().parse(body);

    String orderId = supplierResponse.orderId?.toString()?.trim()
    String status = supplierResponse.status?.toString()?.trim()
    String supplierOrderId = supplierResponse.supplierOrderId?.toString()?.trim()
    String confirmedDate = supplierResponse.confirmedDeliveryDate?.toString()?.trim()

    // Validate required fields
    if (!orderId) throw new IllegalStateException("orderId is missing")
    if (!status) throw new IllegalStateException("Supplier response status is missing")
    if (!supplierOrderId) throw new IllegalStateException("SupplierOrderId is missing")
    if (!confirmedDate) throw new IllegalStateException("ConfirmedDeliveryDate is missing")

    message.setProperty("orderId", orderId);
    message.setProperty("status", status);
    message.setProperty("supplierOrderId", supplierOrderId);
    message.setProperty("confirmedDeliveryDate", confirmedDate);
    
    message.setHeader("X-CSRF-Token", "Fetch");
    message.setHeader("Accept", "application/json");
    

    return message;
}