
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

// Membaca JSON dari request callback
app.use(express.json());

// Lokasi log sementara di Vercel
const logFile = path.join("/tmp", "payment_log.txt");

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

  // Simpan log sementara
  try {
    fs.appendFileSync(
      logFile,
      JSON.stringify(logEntry) + "\n"
    );
  } catch (error) {
    console.error("Gagal menyimpan log:", error.message);
  }

  // Respons tetap sama seperti sebelumnya
  res.status(200).json({
    status: "received",
  });
});

// Endpoint pengecekan server
app.get("/", (req, res) => {
  res.send("Payment Callback Server Aktif!");
});

// Export aplikasi untuk Vercel
module.exports = app;
