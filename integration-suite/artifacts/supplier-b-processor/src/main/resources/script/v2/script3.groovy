// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

import com.sap.it.script.v2.api.Message;
import groovy.json.JsonSlurper;
import groovy.xml.MarkupBuilder;
import java.io.Reader;

def Message processData(Message message) {
    
    /*
        Body that we have:
            {
                "PurchaseOrder": "450000001",
                "Supplier": "SUPPLIER_A",
                "Material": "MAT-100",
                "OrderQuantity": 500,
                "DeliveryDate": "2026-09-15"
            }
        We transfer into xml for the POST SUPPLIER_B API request
    */
    
    Reader body = message.getBody(java.io.Reader);
    
    def input = new JsonSlurper().parse(body);
    if(!input.PurchaseOrder) {
        throw new IllegalArgumentException("PurchaseOrder is missing");
    };
    
    if(!input.Supplier) {
        throw new IllegalArgumentException("Material is missing");
    };
    
    if(!input.OrderQuantity){
        throw new IllegalArgumentException("OrderQuantity is missing");
    };
    
    if(!input.DeliveryDate){
        throw new IllegalArgumentException("DeliveryDate is missing");
    };
    
    def writer = new StringWriter();
    def xml = new MarkupBuilder(writer);
    
    xml.Order {
        Number(input.PurchaseOrder)
        Article(input.Material)
        Quantity(input.OrderQuantity)
        
        if(input.DeliveryDate){
            RequestDeliveryDate(input.DeliveryDate)
        }
    };
    

    
    message.setBody(writer.toString());
    message.setHeader("Content-Type", "application/xml");
    
    // TEST Exception Subprocess
    // throw new IllegalStateException("TEST ERROR for Supplier B");
    
    return message;
}