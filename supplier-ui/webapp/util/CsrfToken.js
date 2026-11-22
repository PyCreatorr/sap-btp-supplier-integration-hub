sap.ui.define([], function () { "use strict";
    return {
        getCsrfToken: async function (sServiceRoot, fnFetch = fetch) {

                            // 1. Get CSRF token from RAP service
                            const tokenResponse = await fnFetch(sServiceRoot, {
                                method: "GET",
                                credentials: "include",
                                headers: {
                                    "x-csrf-token": "fetch"
                                    }
                                }
                            );

                            if (!tokenResponse.ok) {
                                throw new Error(
                                    `Could not fetch CSRF token: ${tokenResponse.status}`
                                );
                            }
                            
                            const csrfToken =
                                tokenResponse.headers.get("X-CSRF-Token");

                            if (!csrfToken) {
                                throw new Error("CSRF token is missing");
                            }

                            return csrfToken;
        }
    };

});