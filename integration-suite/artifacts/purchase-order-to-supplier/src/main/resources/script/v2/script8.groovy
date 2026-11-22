// This is Groovy Flowstep Version 2.x, running with Groovy runtime 4, Downgrade the script if older behaviour needed.

package script.v2

/* Refer the link below to learn more about the use cases of script.
https://help.sap.com/viewer/368c481cd6954bdfa5d0435479fd4eaf/Cloud/en/148851bf8192412cba1f9d2c17f4bd25.html

If you want to know more about the SCRIPT APIs, refer the link below
https://help.sap.com/doc/a56f52e1a58e4e2bac7f7adbf45b2e26/Cloud/en/index.html */
import com.sap.it.script.v2.api.Message;
import groovy.json.JsonSlurper
import java.io.Reader

def Message processData(Message message) {
    Reader body = message.getBody(java.io.Reader)

    def json = new JsonSlurper().parse(body)

    String accessToken = json.access_token

    if (!accessToken) {
        throw new IllegalStateException(
            "No access_token found in UAA response"
        )
    }

    message.setHeader(
        "Authorization",
        "Bearer ${accessToken}"
    )

    message.setHeader(
        "Accept",
        "application/json"
    )

    // TEST: read the header immediately again
    String authorization =
        message.getHeader("Authorization", String)

    if (!authorization) {
        throw new IllegalStateException(
            "Bearer token was extracted, but Authorization header could not be set"
        )
    }

    // Do NOT expose the actual token
    message.setBody(
        """{
          "status": "OK",
          "uaaTokenReceived": true,
          "authorizationHeaderSet": true,
          "tokenLength": ${accessToken.length()}
        }"""
    )

    return message
}