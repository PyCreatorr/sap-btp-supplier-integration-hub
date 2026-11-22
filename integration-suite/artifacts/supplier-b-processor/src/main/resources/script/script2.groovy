package script

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.gateway.ip.core.customdev.util.Message;

def Message processData(Message message) {
    
    /* 
        Save CSRF token and session cookie for the following PATCH request. 
    */

    String csrfToken = message.getHeader("X-CSRF-Token", String)?.trim()

    if (!csrfToken) {
        throw new IllegalStateException("CSRF token is missing")
    }

    String cookieHeader = message.getHeader("Set-Cookie", String)?.trim()

    if (!cookieHeader) {
        throw new IllegalStateException("CSRF session cookie is missing")
    }

    // Save CSRF token and session cookie for the following PATCH request.
    message.setProperty("abapCsrfToken", csrfToken)
    message.setProperty("abapCookie", cookieHeader)

    return message;
}