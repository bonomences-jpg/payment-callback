const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.json());

const logFile = path.join("/tmp", "payment_log.txt");

app.get("/", (req, res) => {
  res.send("Payment Callback Server Aktif!");
});

app.post("/callback", async (req, res) => {
  const ip =
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress;

  const callback = req.body;

  console.log("=== Payment Callback Diterima ===");
  console.log("IP Pengirim:", ip);
  console.log("Body:", callback);

  const logEntry = {
    timestamp: new Date().toISOString(),
    ip,
    body: callback,
  };

  try {
    fs.appendFileSync(
      logFile,
      JSON.stringify(logEntry) + "\n"
    );
  } catch (error) {
    console.error("Gagal menyimpan log:", error.message);
  }

  // Validasi konfigurasi forwarding
  const backendUrl = process.env.QR_BACKEND_URL;
  const callbackSecret = process.env.QR_CALLBACK_SECRET;

  if (!backendUrl || !callbackSecret) {
    console.error("[FORWARD ERROR] Environment variable belum lengkap");

    return res.status(500).json({
      status: "forward_failed",
      message: "Backend URL atau callback secret belum dikonfigurasi",
    });
  }

  try {
    const response = await fetch(
      `${backendUrl.replace(/\/+$/, "")}/api/payment-callback`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-callback-secret": callbackSecret,
        },
        body: JSON.stringify(callback),
        signal: AbortSignal.timeout(15000),
      }
    );

    const result = await response.text();

    console.log("[FORWARD RESULT]", {
      status: response.status,
      response: result,
      partnerRef: callback.partnerRef,
    });

    if (!response.ok) {
      return res.status(502).json({
        status: "forward_failed",
        backendStatus: response.status,
        response: result,
      });
    }

    return res.status(200).json({
      status: "received",
      forwarded: true,
      partnerRef: callback.partnerRef,
    });

  } catch (error) {
    console.error("[FORWARD ERROR]", error.message);

    return res.status(502).json({
      status: "forward_failed",
      message: error.message,
    });
  }
});

module.exports = app;
