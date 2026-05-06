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
            chat_id: CONFIG.TELEGRAM.CHAT_ID,
            text: msg,
            parse_mode: 'Markdown'
        });
    } catch (e) { console.error("Lỗi Telegram"); }
}

async function scanMarket() {
    for (const symbol of CONFIG.COINS) {
        try {
            // Đã chuyển sang interval=15m để đánh khung M15
            const res = await axios.get(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=15m&limit=40`);
            const candles = res.data;
            
            const closes = candles.map(c => parseFloat(c[4]));
            const lows = candles.map(c => parseFloat(c[3]));
            const highs = candles.map(c => parseFloat(c[2]));
            const currentPrice = closes[closes.length - 1];
            
            // Tính RSI 14
            const rsiValues = TI.RSI.calculate({ values: closes, period: 14 });
            const currentRSI = rsiValues[rsiValues.length - 1];

            // Logic Quét thanh khoản M15 (Liquidity Sweep)
            const lastLow = lows[lows.length - 1];
            const prevMinLow = Math.min(...lows.slice(-21, -1)); // So sánh với đáy của 20 nến trước (5 tiếng)
            const isSweepLow = lastLow < prevMinLow;

            const lastHigh = highs[highs.length - 1];
            const prevMaxHigh = Math.max(...highs.slice(-21, -1));
            const isSweepHigh = lastHigh > prevMaxHigh;

            // Tín hiệu LONG (RSI thấp + Quét đáy)
            if (currentRSI < 30 && isSweepLow) {
                const message = `🚀 **ELITE V36.0 - M15 LONG**\n━━━━━━━━━━━━\n🔥 Cặp: #${symbol}\n📍 Giá: \`${currentPrice}\`\n📊 RSI: \`${currentRSI.toFixed(2)}\`\n💧 Trạng thái: Quét đáy M15!`;
                await sendTele(message);
            } 
            // Tín hiệu SHORT (RSI cao + Quét đỉnh)
            else if (currentRSI > 70 && isSweepHigh) {
                const message = `🔻 **ELITE V36.0 - M15 SHORT**\n━━━━━━━━━━━━\n🔥 Cặp: #${symbol}\n📍 Giá: \`${currentPrice}\`\n📊 RSI: \`${currentRSI.toFixed(2)}\`\n💧 Trạng thái: Quét đỉnh M15!`;
                await sendTele(message);
            }

            console.log(`[${symbol}] M15 Scan: RSI ${currentRSI.toFixed(2)}`);
        } catch (err) {
            console.error(`Lỗi quét ${symbol}`);
        }
    }
}

scanMarket();
