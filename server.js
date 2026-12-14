// server.js - StoneAI + DataStation Backend
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
app.use(express.json());
app.use(cors());

// PASTE YOUR REAL DATASTATION TOKEN HERE ONLY
const DATASTATION_TOKEN = 7574467d9bfa87d483978955259cfe21e53b83f4;

// Base URL from DataStation API Docs in your dashboard
const BASE = "https://api.datastation.com.ng";

app.post('/buy-airtime', async (req, res) => {
  const { phone, amount, network } = req.body;
  // DataStation network codes: 1=MTN, 2=Glo, 3=Airtel, 4=9mobile
  const map = { MTN: 1, Glo: 2, Airtel: 3, "9mobile": 4 };
  try {
    const response = await axios.post(BASE + "/api/topup/", {
      network: map[network] || 1,
      amount: amount,
      mobile_number: phone,
      Ported_number: true,
      airtime_type: "VTU"
    }, {
      headers: {
        "Authorization": `Token ${DATASTATION_TOKEN}`,
        "Content-Type": "application/json"
      }
    });
    res.json(response.data);
  } catch (e) {
    res.status(500).json({ error: e.message, details: e.response?.data });
  }
});

app.post('/buy-data', async (req, res) => {
  const { phone, network, plan_id } = req.body;
  try {
    const response = await axios.post(BASE + "/api/data/", {
      network: network,
      mobile_number: phone,
      plan: plan_id,
      Ported_number: true
    }, {
      headers: { "Authorization": `Token ${DATASTATION_TOKEN}` }
    });
    res.json(response.data);
  } catch (e) {
    res.status(500).json({ error: e.message, details: e.response?.data });
  }
});

app.get('/balance', async (req, res) => {
  try {
    const r = await axios.get(BASE + "/api/user/", {
      headers: { "Authorization": `Token ${DATASTATION_TOKEN}` }
    });
    res.json(r.data);
  } catch(e){ res.json({ error: e.message }); }
});

app.listen(3000, () => console.log("StoneAI DataStation Backend Running"));
