package script

import com.sap.gateway.ip.core.customdev.util.Message;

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