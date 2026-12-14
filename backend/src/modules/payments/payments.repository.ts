import { withTransaction } from "../../config/db";
import { ApiError } from "../../shared/errors";
import type { SimulatePaymentInput } from "./payments.validator";

export interface PaymentSimulationResult {
  idPembayaran: number;
  kodeBooking: string;
  metode: string;
  jumlah: number;
  statusPembayaran: string;
  statusPemesanan: string;
  waktuBayar: string;
}

export async function simulatePayment(
  idPelanggan: number,
  idPengguna: number,
  input: SimulatePaymentInput
): Promise<PaymentSimulationResult> {
  return withTransaction(async (client) => {
    const mRes = await client.query<{
      id_pemesanan: number;
      id_pelanggan: number;
      kode_booking: string;
      status: string;
      total_tagihan: string;
    }>(
      `SELECT id_pemesanan, id_pelanggan, kode_booking, status, total_tagihan
         FROM pemesanan
        WHERE kode_booking = $1
        FOR UPDATE`,
      [input.kodeBooking]
    );

    const pemesanan = mRes.rows[0];
    if (!pemesanan) {
      throw new ApiError(404, "Pemesanan tidak ditemukan.");
    }
    if (pemesanan.id_pelanggan !== idPelanggan) {
      throw new ApiError(403, "Anda tidak memiliki izin membayar pemesanan ini.");
    }
    if (pemesanan.status === "Lunas") {
      throw new ApiError(409, "Pemesanan ini sudah lunas dan tidak dapat dibayar ulang.");
    }
    if (pemesanan.status !== "Menunggu") {
      throw new ApiError(
        409,
        `Pemesanan berstatus ${pemesanan.status} tidak dapat diproses pembayarannya.`
      );
    }

    const payRes = await client.query<{
      id_pembayaran: number;
      metode: string;
      jumlah: string;
      waktu_bayar: Date;
      status: string;
    }>(
      `INSERT INTO pembayaran (id_pemesanan, metode, jumlah, waktu_bayar, status)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP, $4)
       RETURNING id_pembayaran, metode, jumlah, waktu_bayar, status`,
      [pemesanan.id_pemesanan, input.metode, pemesanan.total_tagihan, input.hasil]
    );
    const pembayaran = payRes.rows[0];

    let statusPemesanan = pemesanan.status;
    if (input.hasil === "Berhasil") {
      await client.query(`UPDATE pemesanan SET status = 'Lunas' WHERE id_pemesanan = $1`, [
        pemesanan.id_pemesanan,
      ]);
      await client.query(
        `UPDATE tiket SET status_tiket = 'Aktif' WHERE id_pemesanan = $1 AND status_tiket = 'Menunggu'`,
        [pemesanan.id_pemesanan]
      );
      statusPemesanan = "Lunas";
    }

    await client.query(
      `INSERT INTO notifikasi (id_pengguna, judul, pesan, kategori, referensi_kode)
       VALUES ($1, $2, $3, 'PEMBAYARAN', $4)`,
      [
        idPengguna,
        input.hasil === "Berhasil" ? "Pembayaran Berhasil" : "Pembayaran Gagal",
        input.hasil === "Berhasil"
          ? `Pembayaran untuk ${pemesanan.kode_booking} berhasil. Tiket Anda kini Aktif.`
          : `Simulasi pembayaran untuk ${pemesanan.kode_booking} gagal. Anda dapat mencoba membayar ulang.`,
        pemesanan.kode_booking,
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'SIMULATE_PAYMENT', 'pembayaran', $2, $3)`,
      [
        idPengguna,
        String(pembayaran.id_pembayaran),
        `Simulasi pembayaran ${input.hasil} (${input.metode}) untuk ${pemesanan.kode_booking}`,
      ]
    );

    return {
      idPembayaran: pembayaran.id_pembayaran,
      kodeBooking: pemesanan.kode_booking,
      metode: pembayaran.metode,
      jumlah: Number(pembayaran.jumlah),
      statusPembayaran: pembayaran.status,
      statusPemesanan,
      waktuBayar: pembayaran.waktu_bayar.toISOString(),
    };
  });
}
