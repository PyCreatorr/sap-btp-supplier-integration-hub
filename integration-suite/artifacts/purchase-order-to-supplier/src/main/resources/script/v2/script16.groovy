// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/*
    We get from the SUPPLIER_B Server this xml response:
          const confirmedDeliveryDate = addDays(requestedDeliveryDate, 3);
          const supplierOrderId = upsertOrder({
            orderNumber,
            article,
            quantity,
            requestedDeliveryDate,
            confirmedDeliveryDate,
            status: 'ACCEPTED',
          });
          
          and for supplierOrderId will be returned orderId value.
    
          return sendXml(
            res,
            201,
            `<?xml version="1.0" encoding="UTF-8"?>
              <OrderResponse>
                <Supplier>SUPPLIER_B</Supplier>
                <SupplierOrderId>${escapeXml(supplierOrderId)}</SupplierOrderId>
                <OrderNumber>${escapeXml(orderNumber)}</OrderNumber>
                <Status>ACCEPTED</Status>
                <ConfirmedDeliveryDate>${escapeXml(confirmedDeliveryDate)}</ConfirmedDeliveryDate>
              </OrderResponse>`,
          );
    
    And we need to transform the data into this response:
    {
      "supplierOrderId": "B-TEST-001",
      "status": "ACCEPTED",
      "confirmedDeliveryDate": "2026-09-20"
    }
    
*/

import com.sap.it.script.v2.api.Message;
import groovy.xml.XmlSlurper;
import groovy.json.JsonOutput;
import java.io.Reader;

def Message processData(Message message) {
    
    // 1. Read XML body
    Reader body = message.getBody(java.io.Reader);
    
    // 2. XML -> Groovy object
    def input = new XmlSlurper().parse(body);
    
    if(!input.OrderNumber){
        throw new IllegalStateException("OrderNumber is missing");
    };

    
    if (input.SupplierOrderId.size() == 0) {
        throw new IllegalArgumentException("SupplierOrderId element is missing")
    }
    
    if(!input.SupplierOrderId.text()?.trim()){
        throw new IllegalStateException("SupplierOrderId is empty");
    };
    
    if(!input.Status.text()?.trim()){
        throw new IllegalStateException("Status is missing");
    };
    
    if(!input.ConfirmedDeliveryDate.text()?.trim()){
        throw new IllegalStateException("ConfirmedDeliveryDate is not found");
    };
    
    def output = [
        orderId:                input.OrderNumber.text(),
        supplierOrderId:        input.SupplierOrderId.text(),
        status:                 input.Status.text(),
        confirmedDeliveryDate:  input.ConfirmedDeliveryDate.text()
    ];
    
    message.setBody(JsonOutput.toJson(output));
    message.setHeader("Contenty-Type", "application/json");
    
    // Set orderId as the header to send into the SUPPLIER B JMS to use in the URL as .../PurchaseOrders('${property.orderId}')
    // message.setHeader("orderId", input.OrderNumber);

    

    return message;
}