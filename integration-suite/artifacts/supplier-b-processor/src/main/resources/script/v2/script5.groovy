// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

import com.sap.it.script.v2.api.Message;

def Message processData(Message message) {

    String statusCode = message.getHeader("CamelHttpResponseCode", String)
    String orderId = message.getProperty("orderId")?.toString()?.trim()

    def messageLog = messageLogFactory.getMessageLog(message)

    if (messageLog != null) {
        if (orderId) {
            messageLog.addCustomHeaderProperty("OrderId", orderId)
        }

        if (statusCode) {
            messageLog.addCustomHeaderProperty("SupplierBHttpStatus", statusCode)
        }

        messageLog.addCustomHeaderProperty(
            "IntegrationErrorType",
            "RETRYABLE_TECHNICAL_ERROR"
        )
    }

    return message;
}