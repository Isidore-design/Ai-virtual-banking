// server.js - StoneAI Escrow Paystack Backend
const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY; // Put in server env, NOT in code
const BASE = 'https://api.paystack.co';

// 1. CREATE TRANSACTION + INITIALIZE PAYSTACK PAYMENT
// Frontend sends: { buyerEmail, sellerName, item, price }
// Price is in Naira, Paystack needs Kobo (x100)
app.post('/create-transaction', async (req, res) => {
  const { buyerEmail, item, price } = req.body;
  const fee = Math.round(price * 0.05);
  const total = price + fee;

  try {
    const response = await axios.post(`${BASE}/transaction/initialize`, {
      email: buyerEmail,
      amount: total * 100, // kobo
      metadata: { item, price, fee, custom_fields: [{ display_name: "Item", value: item }] }
    }, { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } });

    // Save to your database: status = WAITING_FOR_PAYMENT, reference = response.data.data.reference
    res.json({ authorization_url: response.data.data.authorization_url, reference: response.data.data.reference, total, fee });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

// 2. VERIFY PAYMENT - Call after buyer pays
app.get('/verify/:reference', async (req, res) => {
  try {
    const r = await axios.get(`${BASE}/transaction/verify/${req.params.reference}`, { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } });
    if(r.data.data.status === 'success'){
      // Update DB: status = PAYMENT_SECURED
      // Start 24h timer only after seller marks Delivered
      // Notify seller: "Payment secured, deliver now"
      return res.json({ success: true, amount: r.data.data.amount / 100 });
    }
    res.json({ success: false });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

// 3. RELEASE TO SELLER - Call when buyer clicks Confirm
// Seller must have a Paystack Recipient Code (from their bank account)
app.post('/release', async (req, res) => {
  const { sellerRecipientCode, sellerAmount, transactionId } = req.body;
  try {
    const r = await axios.post(`${BASE}/transfer`, {
      source: 'balance',
      amount: sellerAmount * 100,
      recipient: sellerRecipientCode,
      reason: `StoneAI Escrow payout for ${transactionId}`
    }, { headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` } });
    // Update DB: status = COMPLETED
    res.json({ success: true, transfer: r.data.data });
  } catch(e){ res.status(500).json({ error: e.message }); }
});

// 4. WEBHOOK - Paystack tells you payment succeeded automatically
app.post('/webhook', (req, res) => {
  const event = req.body.event;
  if(event === 'charge.success'){
    const ref = req.body.data.reference;
    // Update DB: status = PAYMENT_SECURED for that ref
    console.log('Payment secured:', ref);
  }
  res.sendStatus(200);
});

app.listen(3000, () => console.log('StoneAI running on 3000'));
