const axios = require('axios');
const TI = require('technicalindicators');

const CONFIG = {
    COINS: ["BTCUSDT", "ETHUSDT", "SOLUSDT"],
    BALANCE: 3000,
    RISK: 0.01,
    TELEGRAM: {
        TOKEN: "8586899878:AAHONzWJqzUMswUPMjn5xaWvYrwDHSH4OYE",
        CHAT_ID: "7994694689"
    }
};

async function sendTele(msg) {
    try {
        await axios.post(`https://api.telegram.org/bot${CONFIG.TELEGRAM.TOKEN}/sendMessage`, {
            chat_id: CONFIG.TELEGRAM.CHAT_ID, text: msg, parse_mode: 'Markdown'
        });
    } catch (e) { console.error("Lỗi gửi tin nhắn"); }
}

async function scanMarket() {
    for (const symbol of CONFIG.COINS) {
        try {
            const res = await axios.get(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=5m&limit=30`);
            const candles = res.data;
            const closes = candles.map(c => parseFloat(c[4]));
            const lows = candles.map(c => parseFloat(c[3]));
            
            const rsi = TI.RSI.calculate({ values: closes, period: 14 }).pop();
            const lastLow = lows[lows.length - 1];
            const prevMinLow = Math.min(...lows.slice(-13, -1));
            const isSweep = lastLow < prevMinLow;

            if (rsi < 30 && isSweep) {
                const msg = `🚀 **LONG ${symbol}**\n📍 Giá: \`${closes.pop()}\`\n📊 RSI: \`${rsi.toFixed(2)}\`\n💧 Đã quét thanh khoản!`;
                await sendTele(msg);
            }
        } catch (err) { console.log(`Lỗi quét ${symbol}`); }
    }
}
scanMarket();
