// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/*
Convert xml to the JSON structure your existing flow already expects:

<PurchaseOrder>
    <OrderId>450000001</OrderId>
    <Supplier>SUPPLIER_A</Supplier>
    <Material>MAT-100</Material>
    <Quantity>500</Quantity>
    <DeliveryDate>2026-09-15</DeliveryDate>
    <IntegrationStatus>NEW</IntegrationStatus>
    <SupplierOrderId></SupplierOrderId>
    <ConfirmedDeliveryDate></ConfirmedDeliveryDate>
</PurchaseOrder>

{
    "PurchaseOrder": "450000001",
    "Supplier": "SUPPLIER_A",
    "Material": "MAT-100",
    "OrderQuantity": 500,
    "DeliveryDate": "2026-09-15"
}

*/
import com.sap.it.script.v2.api.Message;
import groovy.xml.XmlSlurper;
import groovy.json.JsonOutput;
import java.io.Reader;

def Message processData(Message message) {
    
    // Read the single PurchaseOrder produced by the splitter
    Reader body = message.getBody(java.io.Reader);
    
    def order = new XmlSlurper().parse(body);
    String orderId = order.OrderId.text();
    String supplier = order.Supplier.text();
    String material = order.Material.text();
    String quantityText = order.Quantity.text();
    String deliveryDate = order.DeliveryDate.text();
    
    if(!orderId){
        throw new IllegalStateException("OrderId is missing in split PurchaseOrder");
    }
    
    if(!supplier){
        throw new IllegalStateException("Supplier is missing in split PurchaseOrder");
    };
    
    Integer quantity = quantityText ? quantityText.toInteger() : 0;
    
    def output = [
        PurchaseOrder : orderId,
        Supplier: supplier,
        Material: material,
        OrderQuantity: quantity,
        DeliveryDate: deliveryDate
    ];
    
    // Set orderId as the property, to use in the URL as .../PurchaseOrders('${property.orderId}')
    message.setProperty("orderId", orderId);
    
    message.setBody(JsonOutput.toJson(output));
    message.setHeader("Content-Type", "application/json");
    
    // Set Application Message ID for monitoring
    message.setHeader("SAP_ApplicationID", orderId);
    
    return message;
}