require("dotenv").config();
const { RoomServiceClient } = require("livekit-server-sdk");

const url = process.env.LIVEKIT_URL;
const key = process.env.LIVEKIT_API_KEY;
const secret = process.env.LIVEKIT_API_SECRET;

console.log("URL     :", JSON.stringify(url));
console.log("KEY     :", JSON.stringify(key));
console.log("SECRET  : length =", secret?.length, "| has spaces/quotes =", /["'\s]/.test(secret || ""));

if (!url || !key || !secret) {
  console.error("MISSING value. Check Terra-backend/.env");
  process.exit(1);
}

const client = new RoomServiceClient(url.replace(/^wss:/, "https:"), key, secret);

client
  .listRooms()
  .then((rooms) => console.log("OK: key, secret and URL all match. Rooms:", rooms.length))
  .catch((e) => console.error("FAILED:", e.message));