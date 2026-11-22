sap.ui.define([
    "com/ztp/supplier/supplierintegrationui/util/CsrfToken"
], function (CsrfToken) {
    "use strict";
    QUnit.module("CSRF Token Unit Tests");
    
    QUnit.test("Returns a valid CSRT token", async function (assert) {

        // ARRANGE: Simulate an HTTP response
        const fakeFetch = async function (url, options) {
            assert.strictEqual(
                options.method,
                "GET",
                "HTTP method is GET"
            );

            assert.strictEqual(
                options.headers["x-csrf-token"],
                "fetch",
                "CSRF token is requested"
            );

            return {
                ok: true,
                headers: {
                    get: function (name) {
                        return name === "X-CSRF-Token" ? "test-token-123" : null;
                    }
                }
            };
        };

        //ACT: Execute our function to get the CSRF token
        const token = await CsrfToken.getCsrfToken("/test/service", fakeFetch);

        // ASSERT: Verify the result
        assert.strictEqual(
            token,
            "test-token-123",
            "Returns the correct CSRF token"
        );
    });


    QUnit.test("Rejects HTTP errors", async function (assert) {

        // ARRANGE
        const fakeFetch = async function () {
            return {
                ok: false,
                status: 403
            };
        };

        // ACT
        let caughtError;

        try {
            await CsrfToken.getCsrfToken(
                "/test/service/",
                fakeFetch
            );
        } catch (error) {
            caughtError = error;
        }

        // ASSERT
        assert.strictEqual(
            caughtError && caughtError.message,
            "Could not fetch CSRF token: 403",
            "HTTP error is handled correctly"
        );
    });

    QUnit.test("Rejects missing CSRF token", async function (assert) {
        const fakeFetch = async function () {
            return {
                ok: true,
                status: 200,
                headers: {
                    get: function () {
                        return null;
                    }
                }
            };
        };

        try {
            await CsrfToken.getCsrfToken("/test/service", fakeFetch);
            assert.ok(false, "Expected a missing CSRF token error");
        } catch (error) {
            assert.strictEqual(
                error.message,
                "CSRF token is missing",
                "Missing CSRF token is handled correctly"
            );
        }
    });


 });
