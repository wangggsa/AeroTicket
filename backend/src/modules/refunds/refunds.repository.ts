import { query, withTransaction } from "../../config/db";
import { ApiError } from "../../shared/errors";

export async function cancelTicketAndRequestRefund(params: {
  noTiket: string;
  alasan: string;
  idPelanggan: number;
  idPengguna: number;
}) {
  return withTransaction(async (client) => {
    const tRes = await client.query<{
      id_tiket: number;
      id_pemesanan: number;
      harga_akhir: string;
      status_tiket: string;
      id_pelanggan: number;
      kode_booking: string;
      status_penerbangan: string;
    }>(
      `SELECT t.id_tiket, t.id_pemesanan, t.harga_akhir, t.status_tiket,
              m.id_pelanggan, m.kode_booking, p.status AS status_penerbangan
         FROM tiket t
         JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
         JOIN penerbangan p ON p.id_penerbangan = t.id_penerbangan
        WHERE t.no_tiket = $1
        FOR UPDATE OF t`,
      [params.noTiket]
    );

    const row = tRes.rows[0];
    if (!row) {
      throw new ApiError(404, "Tiket tidak ditemukan.");
    }
    if (row.id_pelanggan !== params.idPelanggan) {
      throw new ApiError(403, "Anda tidak memiliki izin membatalkan tiket ini.");
    }
    if (!["Menunggu", "Aktif"].includes(row.status_tiket)) {
      throw new ApiError(409, `Tiket berstatus ${row.status_tiket} tidak dapat dibatalkan.`);
    }

    await client.query(
      `UPDATE tiket
          SET status_tiket = 'Batal',
              kode_boarding_pass = NULL,
              waktu_check_in = NULL
        WHERE id_tiket = $1`,
      [row.id_tiket]
    );

    // Cek apakah pemesanan sudah memiliki pembayaran Berhasil
    const payRes = await client.query<{ id_pembayaran: number }>(
      `SELECT id_pembayaran
         FROM pembayaran
        WHERE id_pemesanan = $1 AND status = 'Berhasil'
        ORDER BY waktu_bayar DESC
        LIMIT 1`,
      [row.id_pemesanan]
    );

    const pembayaran = payRes.rows[0];
    let refundData: {
      idRefund: number;
      jumlahRefund: number;
      kategoriRefund: string;
      persentasePotongan: number;
      statusRefund: string;
    } | null = null;

    if (pembayaran) {
      let kategoriRefund = "PERMINTAAN_SENDIRI";
      let potongan = 30;
      if (row.status_penerbangan === "Dibatalkan") {
        kategoriRefund = "PEMBATALAN_MASKAPAI";
        potongan = 0;
      } else if (row.status_penerbangan === "Tertunda") {
        kategoriRefund = "KETERLAMBATAN";
        potongan = 10;
      }

      const hargaAkhir = Number(row.harga_akhir);
      const jumlahRefund = Math.round((hargaAkhir * (100 - potongan)) / 100);

      const rfRes = await client.query<{
        id_refund: number;
        jumlah_refund: string;
        kategori_refund: string;
        persentase_potongan: string;
        status_refund: string;
      }>(
        `INSERT INTO refund (
           id_tiket, id_pembayaran, jumlah_refund, alasan,
           status_refund, kategori_refund, persentase_potongan
         )
         VALUES ($1, $2, $3, $4, 'Menunggu', $5, $6)
         RETURNING id_refund, jumlah_refund, kategori_refund, persentase_potongan, status_refund`,
        [
          row.id_tiket,
          pembayaran.id_pembayaran,
          jumlahRefund,
          params.alasan,
          kategoriRefund,
          potongan,
        ]
      );
      const rf = rfRes.rows[0];
      refundData = {
        idRefund: rf.id_refund,
        jumlahRefund: Number(rf.jumlah_refund),
        kategoriRefund: rf.kategori_refund,
        persentasePotongan: Number(rf.persentase_potongan),
        statusRefund: rf.status_refund,
      };
    } else {
      // Jika belum dibayar, cek apakah seluruh tiket dalam pemesanan sudah Batal
      const activeCount = await client.query<{ cnt: string }>(
        `SELECT COUNT(*) AS cnt FROM tiket WHERE id_pemesanan = $1 AND status_tiket <> 'Batal'`,
        [row.id_pemesanan]
      );
      if (Number(activeCount.rows[0]?.cnt ?? 0) === 0) {
        await client.query(`UPDATE pemesanan SET status = 'Batal' WHERE id_pemesanan = $1`, [
          row.id_pemesanan,
        ]);
      }
    }

    await client.query(
      `INSERT INTO notifikasi (id_pengguna, judul, pesan, kategori, referensi_kode)
       VALUES ($1, 'Pembatalan Tiket', $2, 'REFUND', $3)`,
      [
        params.idPengguna,
        refundData
          ? `Tiket ${params.noTiket} dibatalkan. Pengajuan refund ${refundData.kategoriRefund} (potongan ${refundData.persentasePotongan}%) sedang menunggu proses.`
          : `Tiket ${params.noTiket} berhasil dibatalkan.`,
        params.noTiket,
      ]
    );

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'CANCEL_TICKET', 'tiket', $2, $3)`,
      [params.idPengguna, String(row.id_tiket), `Membatalkan tiket ${params.noTiket}`]
    );

    return {
      noTiket: params.noTiket,
      statusTiket: "Batal",
      refund: refundData,
    };
  });
}

export async function listAllRefunds() {
  const res = await query<{
    id_refund: number;
    no_tiket: string;
    kode_booking: string;
    nama_lengkap: string;
    jumlah_refund: string;
    kategori_refund: string;
    persentase_potongan: string;
    alasan: string;
    tanggal_pengajuan: Date;
    tanggal_diproses: Date | null;
    status_refund: string;
  }>(
    `SELECT rf.id_refund, t.no_tiket, m.kode_booking, pn.nama_lengkap,
            rf.jumlah_refund, rf.kategori_refund, rf.persentase_potongan,
            rf.alasan, rf.tanggal_pengajuan, rf.tanggal_diproses, rf.status_refund
       FROM refund rf
       JOIN tiket t ON t.id_tiket = rf.id_tiket
       JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
       JOIN penumpang pn ON pn.id_penumpang = t.id_penumpang
      ORDER BY rf.tanggal_pengajuan DESC`
  );
  return res.rows.map((r) => ({
    idRefund: r.id_refund,
    noTiket: r.no_tiket,
    kodeBooking: r.kode_booking,
    namaLengkap: r.nama_lengkap,
    jumlahRefund: Number(r.jumlah_refund),
    kategoriRefund: r.kategori_refund,
    persentasePotongan: Number(r.persentase_potongan),
    alasan: r.alasan,
    tanggalPengajuan: r.tanggal_pengajuan.toISOString(),
    tanggalDiproses: r.tanggal_diproses ? r.tanggal_diproses.toISOString() : null,
    statusRefund: r.status_refund,
  }));
}

export async function processRefund(params: {
  idRefund: number;
  statusRefund: "Disetujui" | "Ditolak" | "Selesai";
  adminIdPengguna: number;
}) {
  return withTransaction(async (client) => {
    const rfRes = await client.query<{
      id_refund: number;
      status_refund: string;
      no_tiket: string;
      id_pengguna_pelanggan: number | null;
    }>(
      `SELECT rf.id_refund, rf.status_refund, t.no_tiket, pl.id_pengguna AS id_pengguna_pelanggan
         FROM refund rf
         JOIN tiket t ON t.id_tiket = rf.id_tiket
         JOIN pemesanan m ON m.id_pemesanan = t.id_pemesanan
         JOIN pelanggan pl ON pl.id_pelanggan = m.id_pelanggan
        WHERE rf.id_refund = $1
        FOR UPDATE OF rf`,
      [params.idRefund]
    );

    const row = rfRes.rows[0];
    if (!row) {
      throw new ApiError(404, "Data refund tidak ditemukan.");
    }
    if (row.status_refund === "Ditolak" || row.status_refund === "Selesai") {
      throw new ApiError(409, `Refund berstatus ${row.status_refund} sudah final.`);
    }

    const upd = await client.query<{
      id_refund: number;
      status_refund: string;
      tanggal_diproses: Date;
    }>(
      `UPDATE refund
          SET status_refund = $1,
              tanggal_diproses = COALESCE(tanggal_diproses, CURRENT_TIMESTAMP)
        WHERE id_refund = $2
        RETURNING id_refund, status_refund, tanggal_diproses`,
      [params.statusRefund, params.idRefund]
    );

    if (row.id_pengguna_pelanggan) {
      await client.query(
        `INSERT INTO notifikasi (id_pengguna, judul, pesan, kategori, referensi_kode)
         VALUES ($1, 'Pembaruan Status Refund', $2, 'REFUND', $3)`,
        [
          row.id_pengguna_pelanggan,
          `Status refund untuk tiket ${row.no_tiket} kini: ${params.statusRefund}.`,
          row.no_tiket,
        ]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (id_pengguna, aksi, entitas, id_entitas, ringkasan)
       VALUES ($1, 'PROCESS_REFUND', 'refund', $2, $3)`,
      [
        params.adminIdPengguna,
        String(params.idRefund),
        `Memproses refund #${params.idRefund} menjadi ${params.statusRefund}`,
      ]
    );

    return {
      idRefund: upd.rows[0].id_refund,
      statusRefund: upd.rows[0].status_refund,
      tanggalDiproses: upd.rows[0].tanggal_diproses.toISOString(),
    };
  });
}
