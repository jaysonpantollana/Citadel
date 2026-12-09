// @context: Announcements overlay — user notifications from Supabase
import React, { useEffect, useState } from "react";
import { X, Megaphone } from "lucide-react";
import { FocusTrap } from "./ui/FocusTrap";
import { getSupabase } from "../lib/supabaseClient";

interface AnnouncementsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  date: string;
  isNew: boolean;
}

export function AnnouncementsOverlay({
  isOpen,
  onClose,
}: AnnouncementsOverlayProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const sb = getSupabase();
        const { data: userData } = await sb.auth.getUser();
        if (!userData.user) {
          setAnnouncements([]);
          return;
        }
        const { data } = await sb
          .from("notifications")
          .select("*")
          .eq("user_id", userData.user.id)
          .eq("type", "system")
          .order("created_at", { ascending: false });
        setAnnouncements(
          (data ?? []).map((n) => ({
            id: n.id,
            title: n.title,
            message: n.body ?? "",
            date: n.created_at,
            isNew: !n.is_read,
          })),
        );
      } catch {
        setAnnouncements([]);
      }
    })();
  }, [isOpen]);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          <FocusTrap
            onClose={onClose}
            ariaLabel="Announcements"
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl z-10 overflow-hidden flex flex-col max-h-[90dvh]"
          >
            <div className="flex items-center justify-between p-6 border-b border-neutral-100 shrink-0">
              <h3 className="text-xl font-bold font-display flex items-center gap-2">
                <Megaphone size={24} className="text-black" />
                Announcements
              </h3>
              <button
                onClick={onClose}
                className="p-2 bg-neutral-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 bg-neutral-50">
              {announcements.length === 0 && (
                <p className="text-center text-neutral-500 text-sm py-8">
                  No announcements yet.
                </p>
              )}
              {announcements.map((announcement) => (
                <div
                  key={announcement.id}
                  className="bg-white p-5 rounded-2xl border border-neutral-100 shadow-sm relative overflow-hidden"
                >
                  {announcement.isNew && (
                    <div className="absolute top-0 right-0">
                      <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg uppercase tracking-wider">
                        New
                      </span>
                    </div>
                  )}
                  <h4 className="text-base font-bold text-neutral-900 mb-1 pr-8">
                    {announcement.title}
                  </h4>
                  <p className="text-neutral-600 text-sm leading-relaxed mb-3">
                    {announcement.message}
                  </p>
                  <p className="text-xs text-neutral-400 font-medium">
                    {new Date(announcement.date).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
              ))}
            </div>
          </FocusTrap>
        </div>
      )}
    </>
  );
}
