// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.it.script.v2.api.Message;
import groovy.xml.XmlSlurper;
import java.io.Reader;

def Message processData(Message message) {

/*
Parse return server rejection xml response:
    <OrderResponse>
        <Status>REJECTED</Status>
        <OrderNumber>450000004</OrderNumber>
        <Reason>ARTICLE_UNKNOWN</Reason>
    </OrderResponse>
*/

    Reader body = message.getBody(java.io.Reader);
    def response = new XmlSlurper().parse(body);

    String orderId = response.OrderNumber.text()?.trim()
    String status = response.Status.text()?.trim()
    String reason = response.Reason.text()?.trim()

    if (!orderId) throw new IllegalStateException("OrderNumber is missing")
    if (!status) throw new IllegalStateException("Status is missing")
    if (!reason) throw new IllegalStateException("Reason is missing")

    message.setProperty("orderId", orderId)
    message.setProperty("status", status)
    message.setProperty("supplierReason", reason)

    def messageLog = messageLogFactory.getMessageLog(message)

    if (messageLog != null) {
        messageLog.addCustomHeaderProperty("OrderId", orderId)
        messageLog.addCustomHeaderProperty("SupplierBStatus", status)
        messageLog.addCustomHeaderProperty("SupplierBReason", reason)
    }
    
    message.setHeader("X-CSRF-Token", "Fetch");
    message.setHeader("Accept", "application/json");

    return message;
}