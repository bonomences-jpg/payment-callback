
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.json());

const logFile = path.join("/tmp", "payment_log.txt");

// Halaman pengecekan server
app.get("/", (req, res) => {
  res.send("Payment Callback Server Aktif!");
});

// Endpoint callback payment gateway
app.post("/callback", (req, res) => {
  const ip =
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress;

  console.log("=== Payment Callback Diterima ===");
  console.log("IP Pengirim:", ip);
  console.log("Body:", req.body);

  const logEntry = {
    timestamp: new Date().toISOString(),
    ip,
    body: req.body,
  };

  try {
    fs.appendFileSync(
      logFile,
      JSON.stringify(logEntry) + "\n"
    );
  } catch (error) {
    console.error("Gagal menyimpan log:", error.message);
  }

  res.status(200).json({
    status: "received",
  });
});

module.exports = app;
