"use client";

import { AppShell } from "@/components/layout/AppShell";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatTanggalWaktuWib } from "@/lib/format";
import { Bell } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";

interface NotificationItem {
  idNotifikasi: number;
  judul: string;
  pesan: string;
  kategori: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotifikasiPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<NotificationItem[]>("/notifications", { token });
      setItems(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gagal memuat notifikasi.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: number) => {
    if (!token) return;
    try {
      await apiRequest(`/notifications/${id}/read`, { method: "PATCH", token });
      await loadNotifications();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gagal memperbarui notifikasi.");
    }
  };

  return (
    <AppShell requiredRole="PELANGGAN" title="Notifikasi Saya">
      <div className="space-y-3">
        {error ? (
          <ErrorState message={error} onRetry={loadNotifications} />
        ) : loading ? (
          <div className="space-y-3">
            <LoadingSkeleton lines={2} />
            <LoadingSkeleton lines={2} />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" aria-hidden="true" />}
            title="Belum ada notifikasi"
            description="Pembaruan pemesanan, pembayaran, check-in, dan refund akan muncul di sini."
          />
        ) : (
          items.map((n) => (
            <article
              key={n.idNotifikasi}
              className={`rounded-card border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                n.isRead
                  ? "bg-surface/70 border-border opacity-80"
                  : "bg-surface border-primary-border"
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-sm text-foreground">{n.judul}</h2>
                  <StatusBadge variant={n.isRead ? "neutral" : "primary"}>
                    {n.kategori}
                  </StatusBadge>
                </div>
                <p className="text-sm text-secondary">{n.pesan}</p>
                <p className="text-xs text-secondary tabular-nums">
                  {formatTanggalWaktuWib(n.createdAt)}
                </p>
              </div>
              {!n.isRead && (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => markRead(n.idNotifikasi)}
                  className="w-full sm:w-auto shrink-0"
                >
                  Tandai Dibaca
                </Button>
              )}
            </article>
          ))
        )}
      </div>
    </AppShell>
  );
}
