export interface FlightSearchItem {
  idPenerbangan: number;
  noPenerbangan: string;
  idTarif: number;
  idKelas: number;
  namaKelas: string;
  harga: number;
  kuotaKursi: number;
  sisaKuota: number;
  bagasiKabinKg: number;
  bagasiTercatatKg: number;
  waktuBerangkat: string;
  waktuTiba: string;
  status: string;
  terminalKeberangkatan: string | null;
  gateKeberangkatan: string | null;
  asal: {
    kodeIata: string;
    namaBandara: string;
    kota: string;
  };
  tujuan: {
    kodeIata: string;
    namaBandara: string;
    kota: string;
  };
  maskapai: {
    kodeIata: string;
    namaMaskapai: string;
  };
  pesawat: {
    tipePesawat: string;
  };
}

export interface FlightMeta {
  bandara: Array<{ idBandara: number; kodeIata: string; namaBandara: string; kota: string }>;
  maskapai: Array<{ idMaskapai: number; kodeIata: string; namaMaskapai: string }>;
  kelasKabin: Array<{ idKelas: number; namaKelas: string }>;
}
