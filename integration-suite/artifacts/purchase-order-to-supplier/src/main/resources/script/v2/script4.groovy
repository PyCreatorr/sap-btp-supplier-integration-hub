// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

import com.sap.it.script.v2.api.Message;
import groovy.json.JsonSlurper;
import java.io.Reader;


def Message processData(Message message) {
    
    // Read the incoming JSON body sent by Fiori/proxy, for example: {"orderIds":["450000001","450000003"]}
    Reader body = message.getBody(java.io.Reader);
    
    def input = new JsonSlurper().parse(body);
    
    // Stop processing if no purchase orders were selected
    if (!input.orderIds || input.orderIds.isEmpty()) {
        throw new IllegalArgumentException("No orderIds provided")
    }
    
    // Convert the selected OrderIds into an OData filter expression:
    // OrderId eq '450000001' or OrderId eq '450000003'
    String orderFilter = input.orderIds.collect{ orderId -> "OrderId eq '${orderId}'"}.join(" or ");
    
    // Process only selected orders that still have IntegrationStatus = NEW
    String query = "\$filter=(IntegrationStatus eq 'NEW' or IntegrationStatus eq 'REJECTED') and (${orderFilter})"
    
    // CamelHttpQuery dynamically supplies the query string for the following HTTP receiver call
    // Important: remove this header after the filtered PurchaseOrders GET so it does not affect later HTTP calls
    //message.setHeader("CamelHttpQuery", "\$filter=OrderId eq '450000003'");
    message.setHeader("CamelHttpQuery", query)

    // Request a CSRF token from the RAP service for later modifying requests
    message.setHeader("X-CSRF-Token", "Fetch");
    
    // Ask the RAP OData service to return JSON
    message.setHeader("Accept", "application/json");

    return message;
}