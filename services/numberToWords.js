// Sayıyı Türkçe Metne Çevirme Servisi

const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const BASAMAKLAR = ['', 'bin', 'milyon', 'milyar', 'trilyon', 'katrilyon'];

function ucluOku(sayiStr) {
  const sayi = parseInt(sayiStr, 10);
  if (sayi === 0) return '';

  const yuzler = Math.floor(sayi / 100);
  const onlar = Math.floor((sayi % 100) / 10);
  const birler = sayi % 10;

  let metin = '';
  if (yuzler > 1) {
    metin += BIRLER[yuzler] + ' yüz ';
  } else if (yuzler === 1) {
    metin += 'yüz ';
  }

  if (onlar > 0) {
    metin += ONLAR[onlar] + ' ';
  }

  if (birler > 0) {
    metin += BIRLER[birler] + ' ';
  }

  return metin.trim();
}

export function sayiyiYaziyaCevir(girdi) {
  if (girdi === null || girdi === undefined || girdi === '') {
    return 'sıfır';
  }

  let str = String(girdi).trim().replace(',', '.');
  const negatif = str.startsWith('-');
  if (negatif) {
    str = str.substring(1);
  }

  const parcalar = str.split('.');
  const tamKisimStr = parcalar[0];
  const ondalikKisimStr = parcalar[1] || '';

  if (!/^\d+$/.test(tamKisimStr)) {
    throw new Error('Geçersiz sayı formatı.');
  }

  if (tamKisimStr === '0' && (!ondalikKisimStr || /^0+$/.test(ondalikKisimStr))) {
    return 'sıfır';
  }

  // Üçerli gruplara ayır (sağdan sola)
  const gruplar = [];
  let s = tamKisimStr;
  while (s.length > 0) {
    const baslangic = Math.max(0, s.length - 3);
    gruplar.push(s.substring(baslangic));
    s = s.substring(0, baslangic);
  }

  const okunusParcalari = [];
  for (let i = 0; i < gruplar.length; i++) {
    const grupSayi = parseInt(gruplar[i], 10);
    if (grupSayi === 0) continue;

    const grupMetin = ucluOku(gruplar[i]);
    const basamakAdi = BASAMAKLAR[i];

    if (i === 1 && grupSayi === 1) {
      // 1000 için "bir bin" değil "bin" denir
      okunusParcalari.unshift('bin');
    } else {
      okunusParcalari.unshift(`${grupMetin} ${basamakAdi}`.trim());
    }
  }

  let sonuc = okunusParcalari.join(' ').trim();
  if (!sonuc && tamKisimStr === '0') {
    sonuc = 'sıfır';
  }

  if (ondalikKisimStr && parseInt(ondalikKisimStr, 10) > 0) {
    const kurusMetin = sayiyiYaziyaCevir(ondalikKisimStr);
    sonuc += ` virgül ${kurusMetin}`;
  }

  return (negatif ? 'eksi ' : '') + sonuc;
}
