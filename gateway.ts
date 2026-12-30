/**
 * Sengaja fail-closed: endpoint, payload, dan signature gateway khusus
 * api-pg.autogopay.site belum diverifikasi dari dokumentasi resmi.
 * Jangan mengganti ini dengan endpoint tebakan. Implementasikan setelah
 * memperoleh dokumen sandbox, contoh payload, dan aturan callback.
 */
export function paymentGatewayNotConfigured(): never {
  throw new Error(
    "Payment gateway belum diaktifkan. Minta dokumentasi resmi sandbox api-pg.autogopay.site sebelum menerima pembayaran."
  );
}
