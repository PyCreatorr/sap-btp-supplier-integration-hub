// Groovy Flowstep Version 2.x, running with Groovy runtime 4.

package script.v2

import com.sap.it.script.v2.api.Message
import groovy.json.JsonSlurper
import groovy.json.JsonOutput
import java.io.Reader

def Message processData(Message message) {

    // Read CSRF context
    String csrfToken = message.getProperty("abapCsrfToken")?.toString()?.trim()
    if (!csrfToken) throw new IllegalStateException("Property abapCsrfToken is missing")

    String cookie = message.getProperty("abapCookie")?.toString()?.trim()

    // First try values already stored as exchange properties
    String orderId = message.getProperty("orderId")?.toString()?.trim()
    String status = message.getProperty("status")?.toString()?.trim()
    String supplierOrderId = message.getProperty("supplierOrderId")?.toString()?.trim()
    String confirmedDate = message.getProperty("confirmedDeliveryDate")?.toString()?.trim()

    // Otherwise read normalized supplier response from body
    if (!orderId || !status || !supplierOrderId || !confirmedDate) {

        Reader body = message.getBody(java.io.Reader)
        def supplierResponse = new JsonSlurper().parse(body)

        orderId = supplierResponse.orderId?.toString()?.trim()
        status = supplierResponse.status?.toString()?.trim()
        supplierOrderId = supplierResponse.supplierOrderId?.toString()?.trim()
        confirmedDate = supplierResponse.confirmedDeliveryDate?.toString()?.trim()
    }

    // Validate required fields
    if (!orderId) throw new IllegalStateException("orderId is missing")
    if (!status) throw new IllegalStateException("Supplier response status is missing")
    if (!supplierOrderId) throw new IllegalStateException("SupplierOrderId is missing")
    if (!confirmedDate) throw new IllegalStateException("ConfirmedDeliveryDate is missing")

    // Used later in PATCH URL
    message.setProperty("orderId", orderId)

    // Convert timestamp to YYYY-MM-DD
    if (confirmedDate.length() >= 10) confirmedDate = confirmedDate.substring(0, 10)

    // Build RAP PATCH payload
    def patchBody = [
        IntegrationStatus     : status,
        SupplierOrderId       : supplierOrderId,
        ConfirmedDeliveryDate : confirmedDate
    ]

    // Prepare ABAP OData PATCH request
    message.setHeader("X-CSRF-Token", csrfToken)
    message.setHeader("Content-Type", "application/json")
    message.setHeader("Accept", "application/json")

    // Forward session cookie if it was captured during CSRF fetch
    if (cookie) message.setHeader("Cookie", cookie)

    message.setBody(JsonOutput.toJson(patchBody))

    // Application Message ID for monitoring
    message.setHeader("SAP_ApplicationID", orderId)

    return message
}