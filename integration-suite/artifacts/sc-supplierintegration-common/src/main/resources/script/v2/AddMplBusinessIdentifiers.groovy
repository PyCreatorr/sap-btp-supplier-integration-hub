// This is Groovy Script Version 2.x, running with Groovy runtime 4.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.it.script.v2.api.Message;

def Message processData(Message message) {

    String orderId = message.getProperty("orderId")?.toString()?.trim();
    String supplier = message.getProperty("supplier")?.toString()?.trim();
    
    def messageLog = messageLogFactory.getMessageLog(message);
    
    if(messageLog != null){
        if(orderId) messageLog.addCustomHeaderProperty("OrderId", orderId);
    };
    
    if(supplier) messageLog.addCustomHeaderProperty("Supplier", supplier);

    return message;
}