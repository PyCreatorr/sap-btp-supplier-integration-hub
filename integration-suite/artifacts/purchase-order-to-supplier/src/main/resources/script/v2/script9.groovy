// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2


/*
{
    "@odata.context": "$metadata#PurchaseOrders",
    "@odata.metadataEtag": "W/\"20260904094925\"",
    "value": [
        {
            "OrderId": "450000001",
            "Supplier": "SUPPLIER_A",
            "Material": "MAT-100",
            "Quantity": 500,
            "DeliveryDate": "2026-09-15",
            "IntegrationStatus": "NEW",
            "SupplierOrderId": "",
            "ConfirmedDeliveryDate": null,
            "SAP__Messages": []
        },
        {
            "OrderId": "450000002",
            "Supplier": "SUPPLIER_B",
            "Material": "MAT-200",
            "Quantity": 250,
            "DeliveryDate": "2026-09-18",
            "IntegrationStatus": "NEW",
            "SupplierOrderId": "",
            "ConfirmedDeliveryDate": null,
            "SAP__Messages": []
        },
        {
            "OrderId": "450000003",
            "Supplier": "SUPPLIER_A",
            "Material": "MAT-100",
            "Quantity": 100,
            "DeliveryDate": "2026-09-20",
            "IntegrationStatus": "NEW",
            "SupplierOrderId": "",
            "ConfirmedDeliveryDate": null,
            "SAP__Messages": []
        }
    ]
}



If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

import com.sap.it.script.v2.api.Message;
import groovy.json.JsonSlurper;
import groovy.xml.MarkupBuilder;
import java.io.Reader;

def Message processData(Message message) {
    
    Reader body = message.getBody(java.io.Reader);
    
    def response = new JsonSlurper().parse(body);
    
    def orders = response.value;
    
    if(orders == null) {
        throw new IllegalStateException("ABAP OData response does not contain 'value'");
    };
    
    // Get X-CSRF-Token
    
        String csrfToken =  message.getHeader("X-CSRF-Token", String.class)

    if (!csrfToken || csrfToken == "Fetch") {
        throw new IllegalStateException(
            "No real CSRF token returned by ABAP"
        )
    }
    
    // Create xml
    
    def writer = new StringWriter();
    
    def xml = new MarkupBuilder(writer);
    
    xml.PurchaseOrders {
        for(def currentOrder in orders){
            PurchaseOrder{
                OrderId(currentOrder.OrderId ?: "")
                Supplier(currentOrder.Supplier ?: "")
                Material(currentOrder.Material ?: "")
                Quantity(currentOrder.Quantity ?: 0)
                DeliveryDate(currentOrder.DeliveryDate ?: "")
                IntegrationStatus(currentOrder.IntegrationStatus ?: "")
                SupplierOrderId(currentOrder.SupplierOrderId ?: "")
                ConfirmedDeliveryDate(currentOrder.ConfirmedDeliveryDate ?: "")
                
            };
            
        };
        
    };
    
    message.setBody(writer.toString());
    
    message.setHeader("Content-Type","application/xml");
    
    // Remove ?$filter=IntegrationStatus eq 'NEW' and (OrderId eq '450000003')
    def headers = message.getHeaders();
    headers.remove("CamelHttpQuery");
    

    // Save X-CSRF-Token
    message.setProperty("abapCsrfToken", csrfToken);
    
    // ABAP Bearer token must not continue to suppliers
    message.getHeaders().remove("Authorization");

    return message;
}