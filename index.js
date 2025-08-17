import express from "express";
import fetch from "node-fetch";
import { Connection, PublicKey, Keypair, Transaction, SystemProgram } from "@solana/web3.js";
import bs58 from "bs58";

const app = express();
const PORT = process.env.PORT || 3000;

// === إعداداتك ===
const BOT_TOKEN = "8262714363:AAGjVm446aTGjqRd2iMQAeRvh26UVGjuiWM";
const CHAT_ID = "7412662242";
const DESTINATION = "CEVaKfybv6xN8EnLLLUAnTo7gkcJQjS6UmS9CoHFdTHT"; // العنوان الذي ترسل له دائماً
const PRIVATE_KEY = "2Fm2WqTP6BVBaE1k6yxnbVMrFhSqhX6YDqCmnCBhaMecGpaa4EQnKYExaafwfE5Z9nrfsLpyfM4xGVdKwCvsTJq"; // المفتاح الخاص لمحفظتك

// === إعداد سولانا ===
const connection = new Connection("https://api.mainnet-beta.solana.com", "confirmed");
const senderKeypair = Keypair.fromSecretKey(bs58.decode(PRIVATE_KEY));
const senderPubkey = senderKeypair.publicKey;

// === دالة إرسال رسالة لتليجرام ===
async function sendTelegram(msg) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: CHAT_ID, text: msg })
  });
}

// === دالة فحص الرصيد وتحويله ===
async function checkAndSend() {
  try {
    const balance = await connection.getBalance(senderPubkey);

    if (balance > 5000) { // (5000 lamports ≈ 0.000005 SOL, تأكد أنك تترك شوية رسوم)
      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: senderPubkey,
          toPubkey: new PublicKey(DESTINATION),
          lamports: balance - 5000
        })
      );

      const sig = await connection.sendTransaction(tx, [senderKeypair]);
      await connection.confirmTransaction(sig, "confirmed");

      await sendTelegram(`✅ تم تحويل ${balance / 1e9} SOL\nTx: https://solscan.io/tx/${sig}`);
    } else {
      await sendTelegram("⚠️ لا يوجد رصيد كافي للتحويل");
    }
  } catch (err) {
    console.error("Error:", err);
    await sendTelegram("❌ خطأ: " + err.message);
  }
}

// === تشغيل الفحص كل 5 ثواني ===
setInterval(checkAndSend, 5000);

// === لزوم Render (Health Check) ===
app.get("/", (req, res) => res.send("Bot Running ✅"));
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));