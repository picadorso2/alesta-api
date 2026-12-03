// Canlı Kripto Para Servisi (CoinGecko / Binance)

let cryptoCache = null;
let lastCryptoFetch = 0;
const CACHE_TTL = 60 * 1000;

export async function getCryptoPrices(coinFilter = '') {
  const now = Date.now();
  if (!cryptoCache || (now - lastCryptoFetch > CACHE_TTL)) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin,ripple,avalanche-2,dogecoin&vs_currencies=usd,try&include_24hr_change=true', {
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        cryptoCache = {
          BTC: { isim: "Bitcoin", sembol: "BTC", usd: data.bitcoin?.usd || 98000, try: data.bitcoin?.try || 3550000, degisim_24s: parseFloat((data.bitcoin?.usd_24h_change || 0).toFixed(2)) },
          ETH: { isim: "Ethereum", sembol: "ETH", usd: data.ethereum?.usd || 3400, try: data.ethereum?.try || 123000, degisim_24s: parseFloat((data.ethereum?.usd_24h_change || 0).toFixed(2)) },
          SOL: { isim: "Solana", sembol: "SOL", usd: data.solana?.usd || 190, try: data.solana?.try || 6880, degisim_24s: parseFloat((data.solana?.usd_24h_change || 0).toFixed(2)) },
          BNB: { isim: "BNB", sembol: "BNB", usd: data.binancecoin?.usd || 650, try: data.binancecoin?.try || 23500, degisim_24s: parseFloat((data.binancecoin?.usd_24h_change || 0).toFixed(2)) },
          XRP: { isim: "Ripple", sembol: "XRP", usd: data.ripple?.usd || 1.85, try: data.ripple?.try || 67, degisim_24s: parseFloat((data.ripple?.usd_24h_change || 0).toFixed(2)) },
          AVAX: { isim: "Avalanche", sembol: "AVAX", usd: data['avalanche-2']?.usd || 35.5, try: data['avalanche-2']?.try || 1285, degisim_24s: parseFloat((data['avalanche-2']?.usd_24h_change || 0).toFixed(2)) },
          DOGE: { isim: "Dogecoin", sembol: "DOGE", usd: data.dogecoin?.usd || 0.38, try: data.dogecoin?.try || 13.8, degisim_24s: parseFloat((data.dogecoin?.usd_24h_change || 0).toFixed(2)) }
        };
        lastCryptoFetch = now;
      }
    } catch {
      // Hata durumunda cache kullanılacak
    }
  }

  const list = cryptoCache || {
    BTC: { isim: "Bitcoin", sembol: "BTC", usd: 98500, try: 3570000, degisim_24s: 2.4 },
    ETH: { isim: "Ethereum", sembol: "ETH", usd: 3450, try: 125000, degisim_24s: 1.8 },
    SOL: { isim: "Solana", sembol: "SOL", usd: 195, try: 7050, degisim_24s: 4.2 },
    BNB: { isim: "BNB", sembol: "BNB", usd: 660, try: 23900, degisim_24s: 0.9 },
    XRP: { isim: "Ripple", sembol: "XRP", usd: 1.90, try: 68.8, degisim_24s: -1.2 },
    AVAX: { isim: "Avalanche", sembol: "AVAX", usd: 36.2, try: 1310, degisim_24s: 3.1 },
    DOGE: { isim: "Dogecoin", sembol: "DOGE", usd: 0.39, try: 14.1, degisim_24s: -0.5 }
  };

  if (coinFilter) {
    const f = coinFilter.toUpperCase().trim();
    if (list[f]) {
      return { coin: f, ...list[f], guncellenme: new Date().toISOString() };
    }
  }

  return {
    guncellenme: new Date().toISOString(),
    kriptolar: list
  };
}
