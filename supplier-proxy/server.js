import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const {
    CPI_URL,
    CPI_CLIENT_ID,
    CPI_CLIENT_SECRET
} = process.env;

if (!CPI_URL || !CPI_CLIENT_ID || !CPI_CLIENT_SECRET) {
    throw new Error(
        "Missing CPI_URL, CPI_CLIENT_ID or CPI_CLIENT_SECRET in .env"
    );
}

app.use(
    cors({
        origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/
    })
);

app.use(express.json());

// Call Integration Suite to dispatch purchase orders
app.post("/api/dispatch", async (req, res) => {
    try {
        const { orderIds } = req.body;

        if(!Array.isArray(orderIds) || orderIds.length === 0) {
            res.status(400).json({
                error: "No order IDs provided"
            });
            return;
        }

        console.log("Dispatching orders:", orderIds);

        const credentials = Buffer.from(`${CPI_CLIENT_ID}:${CPI_CLIENT_SECRET}`).toString("base64");

        const targetUrl = `${CPI_URL}/http/purchase-orders/dispatch`;
        console.log("Calling CPI:", targetUrl);


        const response = await fetch(
            targetUrl,
            {
                method: "POST",
                headers: {
                    Authorization: `Basic ${credentials}`
                },
                body: JSON.stringify({ orderIds })
            }
        );

        const body = await response.text();

        console.log(
            `Integration Suite: ${response.status} ${response.statusText}`
        );

        res
            .status(response.status)
            .type(response.headers.get("content-type") || "text/plain")
            .send(body);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: "Integration Suite dispatch failed"
        });
    }
});

app.listen(3001, "127.0.0.1", () => {
    console.log(
        "CPI proxy running at http://127.0.0.1:3001"
    );
});