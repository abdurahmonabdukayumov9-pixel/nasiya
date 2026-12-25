export const fmt = (n) => Number(n).toLocaleString("ru-RU") + " so'm";
export const intOf = (v) => (/^\d+$/.test(String(v)) ? Number(v) : NaN);
export const phoneDigits = (v) => { let d = String(v).replace(/\D/g, ""); if (d.startsWith("998")) d = d.slice(3); return d.slice(0, 9); };
export const fmtPhone = (d) => "+998 " + [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
export const nameErr = (v, l) => !v ? `${l} bo'sh bo'lmasin.` : /\d/.test(v) ? `${l}da raqam bo'lmasligi kerak.` : !/^[\p{L}'ʻ’` -]{2,30}$/u.test(v) ? `${l} faqat harflardan iborat bo'lsin (2-30 belgi).` : "";
// IMEI: 15 ta raqam va Luhn tekshiruvi
export const imeiOk = (v) => /^\d{15}$/.test(v) && [...v].reverse().reduce((a, d, i) => { let n = +d; if (i % 2) { n *= 2; if (n > 9) n -= 9; } return a + n; }, 0) % 10 === 0;
export const phoneErr = (v) => phoneDigits(v).length !== 9 ? "Telefon raqami to'liq emas. Namuna: +998 90 123 45 67." : "";
