// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/*
    For SUPPLIER_A we need to send the json:
    const { orderNumber, product, amount, requestedDeliveryDate } = req.body;
    {
      "orderNumber": "450000001",
      "product": "MAT-100",
      "amount": 100,
      "requestedDeliveryDate":"2026-09-15T22:00:00.000Z"
    }
*/

import com.sap.it.script.v2.api.Message;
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