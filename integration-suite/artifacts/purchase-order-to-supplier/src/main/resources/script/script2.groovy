package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/*
    So after Supplier A:
    {
      "supplier": "SUPPLIER_A",
      "supplierOrderId": "1",
      "orderNumber": "450000001",
      "status": "ACCEPTED",
      "confirmedDeliveryDate": "2026-09-15T22:00:00.000Z"
    }
    becomes:
    {
      "IntegrationStatus": "ACCEPTED",
      "SupplierOrderId": "1",
      "ConfirmedDeliveryDate": "2026-09-15"
    }
*/

import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonSlurper
import groovy.json.JsonOutput
import java.io.Reader

def Message processData(Message message) {
    
    Reader body = message.getBody(java.io.Reader);
    def input = new JsonSlurper().parse(body);
    
    def output = [
        
        orderNumber: input.PurchaseOrder,
        product: input.Material,
        amount: input.OrderQuantity,
        requestedDeliveryDate: input.DeliveryDate
    ]
    
    message.setBody(JsonOutput.toJson(output));
    message.setHeader("Content-Type", "application/json");


    return message;
}