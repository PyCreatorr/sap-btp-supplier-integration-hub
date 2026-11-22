package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

    /*
    We need to transform the text json data into the xml response:
    <Order>
      <Number>450000010</Number>
      <Article>MAT-200</Article>
      <Quantity>250</Quantity>
      <RequestedDeliveryDate>2026-09-20</RequestedDeliveryDate>
    </Order>
    */
    
    
import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonSlurper;
import groovy.xml.MarkupBuilder;
import java.io.Reader;

def Message processData(Message message) {
    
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
    message.setHeader("Content-Type", "application/json");
    
    // TEST Exception Subprocess
    // throw new IllegalStateException("TEST ERROR for Supplier B");
    
    /*To set or modify the body, you can use the following methods.
    def body = message.getBody();
    message.setBody(body + " Body is modified");

    //To set or modify the headers, you can use the following methods.
    def headers = message.getHeaders();
    def value = headers.get("oldHeader");
    message.setHeader("oldHeader", value + " modified");
    message.setHeader("newHeader", "newHeader");

    //To set or modify the properties, you can use the following methods.
    def properties = message.getProperties();
    value = properties.get("oldProperty");
    message.setProperty("oldProperty", value + " modified");
    message.setProperty("newProperty", "newProperty"); */

    return message;
}