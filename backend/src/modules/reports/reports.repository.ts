import { query } from "../../config/db";

export async function getManagementDashboard(startDate?: string, endDate?: string) {
  const dateParams: unknown[] = [];
  let bookingDateWhere = "1=1";
  let paymentDateWhere = "p.status = 'Berhasil'";
  let refundDateWhere = "rf.status_refund IN ('Disetujui', 'Selesai')";

  if (startDate) {
    dateParams.push(startDate);
    bookingDateWhere += ` AND DATE(m.tanggal_pesan) >= $${dateParams.length}::date`;
    paymentDateWhere += ` AND DATE(p.waktu_bayar) >= $${dateParams.length}::date`;
    refundDateWhere += ` AND DATE(rf.tanggal_pengajuan) >= $${dateParams.length}::date`;
  }
  if (endDate) {
    dateParams.push(endDate);
    bookingDateWhere += ` AND DATE(m.tanggal_pesan) <= $${dateParams.length}::date`;
    paymentDateWhere += ` AND DATE(p.waktu_bayar) <= $${dateParams.length}::date`;
    refundDateWhere += ` AND DATE(rf.tanggal_pengajuan) <= $${dateParams.length}::date`;
  }

  const [
    kpiBookings,
    kpiPayments,
    kpiTickets,
    kpiRefunds,
    trendRes,
    airlineRes,
    routeRes,
    loadRes,
  ] = await Promise.all([
    query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM pemesanan m WHERE ${bookingDateWhere}`,
      dateParams
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(p.jumlah), 0) AS total FROM pembayaran p WHERE ${paymentDateWhere}`,
      dateParams
    ),
    query<{ terjual: string; batal: string }>(
      `SELECT COUNT(*) FILTER (WHERE status_tiket <> 'Batal') AS terjual,
                COUNT(*) FILTER (WHERE status_tiket = 'Batal') AS batal
           FROM tiket`
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(rf.jumlah_refund), 0) AS total FROM refund rf WHERE ${refundDateWhere}`,
      dateParams
    ),
    query<{ tanggal: string; jumlah_transaksi: string; total_pendapatan: string }>(
      `SELECT TO_CHAR(DATE(p.waktu_bayar), 'YYYY-MM-DD') AS tanggal,
                COUNT(*) AS jumlah_transaksi,
                SUM(p.jumlah) AS total_pendapatan
           FROM pembayaran p
          WHERE ${paymentDateWhere}
          GROUP BY DATE(p.waktu_bayar)
          ORDER BY DATE(p.waktu_bayar) DESC
          LIMIT 14`,
      dateParams
    ),
    query<{ nama_maskapai: string; tiket_terjual: string; pendapatan_tiket: string }>(
      `SELECT mk.nama_maskapai,
                COUNT(ti.id_tiket) AS tiket_terjual,
                COALESCE(SUM(ti.harga_akhir), 0) AS pendapatan_tiket
           FROM tiket ti
           JOIN penerbangan p ON p.id_penerbangan = ti.id_penerbangan
           JOIN pesawat ps ON ps.id_pesawat = p.id_pesawat
           JOIN maskapai mk ON mk.id_maskapai = ps.id_maskapai
          WHERE ti.status_tiket <> 'Batal'
          GROUP BY mk.id_maskapai, mk.nama_maskapai
          ORDER BY pendapatan_tiket DESC`
    ),
    query<{ asal: string; tujuan: string; tiket_terjual: string }>(
      `SELECT ba.kode_iata AS asal, bt.kode_iata AS tujuan,
                COUNT(ti.id_tiket) AS tiket_terjual
           FROM tiket ti
           JOIN penerbangan p ON p.id_penerbangan = ti.id_penerbangan
           JOIN rute r ON r.id_rute = p.id_rute
           JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
           JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
          WHERE ti.status_tiket <> 'Batal'
          GROUP BY r.id_rute, ba.kode_iata, bt.kode_iata
          ORDER BY tiket_terjual DESC, asal, tujuan
          LIMIT 10`
    ),
    query<{
      no_penerbangan: string;
      rute: string;
      kapasitas: number;
      terisi: string;
    }>(
      `SELECT p.no_penerbangan,
                (ba.kode_iata || ' → ' || bt.kode_iata) AS rute,
                ps.kapasitas,
                COUNT(ti.id_tiket) AS terisi
           FROM penerbangan p
           JOIN pesawat ps ON ps.id_pesawat = p.id_pesawat
           JOIN rute r ON r.id_rute = p.id_rute
           JOIN bandara ba ON ba.id_bandara = r.id_bandara_asal
           JOIN bandara bt ON bt.id_bandara = r.id_bandara_tujuan
           LEFT JOIN tiket ti ON ti.id_penerbangan = p.id_penerbangan AND ti.status_tiket <> 'Batal'
          WHERE p.status <> 'Dibatalkan'
          GROUP BY p.id_penerbangan, p.no_penerbangan, ba.kode_iata, bt.kode_iata, ps.kapasitas
          ORDER BY p.waktu_berangkat DESC
          LIMIT 15`
    ),
  ]);

  return {
    kpi: {
      totalPemesanan: Number(kpiBookings.rows[0]?.total ?? 0),
      totalPendapatanPembayaran: Number(kpiPayments.rows[0]?.total ?? 0),
      tiketTerjual: Number(kpiTickets.rows[0]?.terjual ?? 0),
      jumlahPembatalan: Number(kpiTickets.rows[0]?.batal ?? 0),
      totalRefundDisetujui: Number(kpiRefunds.rows[0]?.total ?? 0),
    },
    trenHarian: trendRes.rows.map((r) => ({
      tanggal: r.tanggal,
      jumlahTransaksi: Number(r.jumlah_transaksi),
      totalPendapatan: Number(r.total_pendapatan),
    })),
    performaMaskapai: airlineRes.rows.map((r) => ({
      namaMaskapai: r.nama_maskapai,
      tiketTerjual: Number(r.tiket_terjual),
      pendapatanTiket: Number(r.pendapatan_tiket),
    })),
    ruteTerlaris: routeRes.rows.map((r) => ({
      asal: r.asal,
      tujuan: r.tujuan,
      tiketTerjual: Number(r.tiket_terjual),
    })),
    keterisianKursi: loadRes.rows.map((r) => {
      const terisi = Number(r.terisi);
      const persentase = r.kapasitas > 0 ? Math.round((terisi / r.kapasitas) * 1000) / 10 : 0;
      return {
        noPenerbangan: r.no_penerbangan,
        rute: r.rute,
        kapasitas: r.kapasitas,
        terisi,
        persentaseTerisi: persentase,
      };
    }),
  };
}
