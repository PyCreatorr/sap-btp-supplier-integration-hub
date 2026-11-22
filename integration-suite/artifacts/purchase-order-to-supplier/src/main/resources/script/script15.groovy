package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/*
    We get this response:
    return res.status(201).json({
      supplier: 'SUPPLIER_A',
      supplierOrderId: String(saved.id),
      orderNumber: saved.order_number,
      status: saved.status,
      confirmedDeliveryDate: saved.confirmed_delivery_date,
    });
    
    We need to transform into this json:
    {
      "status": "ACCEPTED",
      "supplierOrderId": "A-TEST-001",
      "confirmedDeliveryDate": "2026-09-21"
    }
*/

import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonSlurper;
import groovy.JsonOutput;
import java.io.Reader;

def Message processData(Message message) {
    
    Reader body = message.getBody(java.io.Reader);
    def input = new JsonSlurper().parse(body);
    
    def output = [
        status: input.status,
        supplierOrderId: input.supplierOrderId,
        confirmedDeliveryDate: confirmedDeliveryDate
    ];
    
    message.setBody(JsonOutput.toJson(output));
    message.setHeader("Content-Type", "application/json");


    return message;
}