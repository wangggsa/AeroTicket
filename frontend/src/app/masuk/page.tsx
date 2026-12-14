"use client";

import { Alert, Button, Input } from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ROLE_HOME_PATH } from "@/features/auth/types";
import { ApiClientError } from "@/lib/api";
import { Plane } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

export default function MasukPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      router.push(ROLE_HOME_PATH[user.role]);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Terjadi kesalahan saat masuk.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-[440px] space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5 rounded-control">
            <div className="flex h-10 w-10 items-center justify-center rounded-control bg-primary text-white">
              <Plane className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">AeroTiket</span>
          </Link>
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.01em] text-foreground pt-2">
            Masuk ke Akun Anda
          </h1>
          <p className="text-sm text-secondary">
            Gunakan akun Pelanggan, Petugas Check-in, Admin, atau Manajemen.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-card border border-border bg-surface p-6 sm:p-8 space-y-5"
        >
          {error && (
            <Alert variant="error" title="Gagal Masuk">
              {error}
            </Alert>
          )}

          <Input
            label="Alamat Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />

          <Input
            label="Kata Sandi"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
          />

          <Button type="submit" size="lg" isLoading={submitting} className="w-full">
            {submitting ? "Memproses..." : "Masuk"}
          </Button>

          <p className="text-center text-sm text-secondary">
            Belum punya akun Pelanggan?{" "}
            <Link href="/daftar" className="font-semibold text-primary hover:underline">
              Daftar Sekarang
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
