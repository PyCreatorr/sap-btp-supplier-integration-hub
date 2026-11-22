package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */

/* 
UAA sollte dann genau wie in Postman antworten:

{
  "access_token": "...",
  "token_type": "bearer",
  "expires_in": 43199,
  ...
}
*/



import com.sap.gateway.ip.core.customdev.util.Message;
import groovy.json.JsonSlurper

def Message processData(Message message) {
    
    //UAA response body
    Reader body = message.getBody(java.io.Reader);
    
    // Parse JSON response
    def json = new JsonSlurper().parse(body);
    
    //Read access_token
    String access_token = json.access_token;
    
    if(!access_token){
        throw new IllegalStateException("No access_token found in UAA response");
    };
    
    // Prepare Bearer authentication for ABAP OData
    message.setHeader("Authorization", "Bearer ${access_token}");
    
    message.setHeader("Accept", "application/json");
    
    // Token response itself is no longer needed as body
    message.body("");
    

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