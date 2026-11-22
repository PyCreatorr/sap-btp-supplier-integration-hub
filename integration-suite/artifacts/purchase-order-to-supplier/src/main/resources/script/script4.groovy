package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.gateway.ip.core.customdev.util.Message;
import com.sap.it.api.ITApiFactory
import com.sap.it.api.securestore.SecureStoreService
import java.net.URLEncoder

def Message processData(Message message) {
    
    // Name of the User Credentials artifact in Security Material
    def credential =
        secureStoreService.getUserCredential("ABAP_TRIAL_USER")
        
    // Access Integration Suite Secure Store
    def SecureStoreService = ITApiFactory.getService(SecureStoreService.class, null);
    
    if(SecureStoreService == null) {
        throw new IllegalStateException("SecureStoreService isnot available");
    };
    
    // Read username + password securely
    def credential = SecureStoreService.getUserCredential(credentialAlias);
    
    if(credential == null){
        throw new IllegalStateException("Security Material '${credentialAlias}' wasnot found");
    };


    if (credential == null) {
        throw new IllegalStateException(
            "Credential ABAP_TRIAL_USER was not found"
        )
    }

    def username = URLEncoder.encode(
        credential.getUsername(),
        "UTF-8"
    )
    
    // Build OAuth password-grant request body
    message.setBody(
            "grant_type=password" +
            "&username=${username}" +
            "&password=${password}"
        )
    
    message.setHeader("Content-Type", "application/x-www-form-urlencoded");
    
    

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