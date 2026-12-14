export type JenisIdentitas = "KTP" | "KIA" | "PASPOR";

export interface PassengerBookingInput {
  namaLengkap: string;
  jenisIdentitas: JenisIdentitas;
  noIdentitas: string;
  tanggalLahir: string;
  kewarganegaraan: string;
  tanggalKadaluarsaIdentitas?: string | null;
  negaraPenerbit?: string | null;
  idKursi: number;
  layananIds?: number[];
}

export interface CreatedTicketSummary {
  idTiket: number;
  noTiket: string;
  namaPenumpang: string;
  idKursi: number;
  hargaAkhir: number;
  statusTiket: string;
}

export interface BookingCreatedResult {
  idPemesanan: number;
  kodeBooking: string;
  status: string;
  totalTagihan: number;
  batasWaktuBayar: string;
  tiket: CreatedTicketSummary[];
}
