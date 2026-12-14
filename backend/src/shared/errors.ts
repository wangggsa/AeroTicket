export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors?: string[];

  constructor(statusCode: number, message: string, errors?: string[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

interface PgErrorLike {
  code?: string;
  constraint?: string;
  message?: string;
}

/**
 * Memetakan kode error PostgreSQL (constraint & trigger) menjadi ApiError yang aman untuk client.
 */
export function mapPostgresError(error: unknown): ApiError | null {
  if (!error || typeof error !== "object") {
    return null;
  }

  const pgErr = error as PgErrorLike;

  switch (pgErr.code) {
    case "23505":
      return new ApiError(409, "Data sudah ada atau terjadi konflik keunikan.");
    case "23503":
      return new ApiError(
        409,
        "Operasi ditolak karena data masih berelasi atau referensi tidak valid."
      );
    case "23514":
      return new ApiError(400, "Data tidak memenuhi aturan validasi basis data.");
    case "23502":
      return new ApiError(400, "Data wajib tidak boleh kosong.");
    case "P0001":
      return new ApiError(409, pgErr.message ?? "Aturan bisnis basis data tidak terpenuhi.");
    default:
      return null;
  }
}
