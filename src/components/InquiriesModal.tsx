// @context: Inquiries modal — list of property inquiries from potential tenants
// @purpose: Shows inquiries with status, contact info, property reference, and reply action
// @behavior: Tab-based filtering (All/Unread/Replied); status badges with color coding
// @behavior: "Reply via CITADEL" button placeholder; "View Property" link to navigate
// @dependencies: motion, lucide-react, react-router-dom (useNavigate)
// @known-issues: Data comes from viewing_requests; reply button has no actual action

import React, { useEffect, useState } from "react";
import { getSupabase } from "../lib/supabaseClient";
import { useToast } from "./ToastProvider";

import { X, Home } from "lucide-react";
import { FocusTrap } from "./ui/FocusTrap";

interface InquiriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Row shape returned by the viewing_requests select with tenant/property joins. */
interface ViewingRequestRow {
  id: string;
  status: string;
  note: string | null;
  requested_datetime: string;
  profiles: { full_name: string } | null;
  properties: { title: string; owner_id: string } | null;
}

export function InquiriesModal({ isOpen, onClose }: InquiriesModalProps) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<string>("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<
    {
      id: string;
      name: string;
      property: string;
      status: string;
      rawStatus: string;
      when: string;
      message: string;
    }[]
  >([]);
  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      try {
        const sb = getSupabase();
        const { data: userData } = await sb.auth.getUser();
        if (!userData.user) {
          setInquiries([]);
          return;
        }
        const { data } = await sb
          .from("viewing_requests")
          .select(
            "*, profiles:tenant_id(full_name), properties:property_id(title, owner_id)",
          )
          .order("created_at", { ascending: false });
        setInquiries(
          (data ?? [])
            .filter(
              (r: ViewingRequestRow) =>
                r.properties?.owner_id === userData.user!.id,
            )
            .map((r: ViewingRequestRow) => ({
              id: r.id,
              name: r.profiles?.full_name ?? "Tenant",
              property: r.properties?.title ?? "",
              status: r.status === "pending" ? "Unread" : "Responded",
              rawStatus: r.status,
              when: r.requested_datetime,
              message: r.note ?? "Viewing request",
            })),
        );
      } catch {
        setInquiries([]);
      }
    })();
  }, [isOpen]);

  if (!isOpen) return null;

  const filters = ["All", "Unread", "Responded"];

  const filteredInquiries = inquiries.filter((inquiry) => {
    if (filter === "All") return true;
    return inquiry.status === filter;
  });

  const handleDecide = async (id: string, next: "approved" | "declined") => {
    setBusyId(id);
    const { error } = await getSupabase()
      .from("viewing_requests")
      .update({ status: next })
      .eq("id", id);
    setBusyId(null);
    if (error) {
      showToast(error.message, "error");
      return;
    }
    setInquiries((prev) =>
      prev.map((q) =>
        q.id === id ? { ...q, rawStatus: next, status: "Responded" } : q,
      ),
    );
    showToast(
      next === "approved" ? "Viewing approved" : "Viewing declined",
      "success",
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <FocusTrap
        onClose={onClose}
        ariaLabel="Inquiries"
        className="relative w-full max-w-5xl h-[80vh] bg-white rounded-4xl overflow-hidden shadow-2xl z-10 flex flex-col"
      >
        <div className="flex items-center justify-between p-6 border-b border-neutral-100 shrink-0">
          <h2 className="text-xl font-bold text-neutral-900">Inquiries</h2>
          <button
            onClick={onClose}
            className="p-2 bg-neutral-100 rounded-full transition-colors text-neutral-500 text-neutral-900"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col p-6 flex-1 overflow-hidden h-full gap-4">
          {/* Top Filters */}
          <div className="flex flex-wrap gap-2 mb-2 shrink-0">
            {filters.map((f) => {
              const count =
                f === "All"
                  ? inquiries.length
                  : inquiries.filter((i) => i.status === f).length;

              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative flex items-center justify-center px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                    filter === f
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  {f}
                  {count > 0 && f === "Unread" && (
                    <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white border-2 border-white min-w-5 h-5 flex items-center justify-center rounded-full text-[10px] font-bold px-1">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto w-full">
            <div className="flex flex-col">
              {filteredInquiries.map((inquiry, index) => (
                <div
                  key={inquiry.id}
                  className={`group flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 bg-neutral-50 transition-colors ${
                    index !== filteredInquiries.length - 1
                      ? "border-b border-neutral-100"
                      : ""
                  }`}
                >
                  <div className="flex flex-col gap-1.5 flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-3">
                      <h3
                        className={`text-lg truncate ${inquiry.status === "Unread" ? "font-black text-[#17294F]" : "font-bold text-[#17294F]"}`}
                      >
                        {inquiry.name}
                      </h3>
                      {inquiry.status === "Unread" && (
                        <div className="w-2.5 h-2.5 rounded-full bg-[#17294F]/50 shrink-0" />
                      )}
                    </div>
                    <p
                      className={`text-sm truncate ${inquiry.status === "Unread" ? "text-neutral-900 font-bold" : "text-neutral-500"}`}
                    >
                      {inquiry.message}
                    </p>
                  </div>

                  <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-full border border-neutral-200 text-neutral-600 text-xs font-bold">
                        <Home size={12} className="text-[#17294F]" />
                        <span className="hidden sm:inline">
                          {inquiry.property}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-neutral-500">
                        {new Date(inquiry.when).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                      <span
                        className={`px-2 py-1 rounded text-[11px] font-bold capitalize ${
                          inquiry.rawStatus === "approved"
                            ? "bg-green-100 text-green-700"
                            : inquiry.rawStatus === "declined" ||
                                inquiry.rawStatus === "cancelled"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {inquiry.rawStatus}
                      </span>
                    </div>
                    {inquiry.rawStatus === "pending" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === inquiry.id}
                          onClick={() =>
                            void handleDecide(inquiry.id, "approved")
                          }
                          className="px-3 py-1.5 rounded-full bg-[#17294F] text-white text-xs font-bold hover:bg-[#1e3466] transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          Approve viewing
                        </button>
                        <button
                          type="button"
                          disabled={busyId === inquiry.id}
                          onClick={() =>
                            void handleDecide(inquiry.id, "declined")
                          }
                          className="px-3 py-1.5 rounded-full border border-red-300 text-red-600 text-xs font-bold hover:bg-red-50 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {filteredInquiries.length === 0 && (
                <div className="p-12 text-center text-neutral-400 font-medium">
                  No inquiries found for this filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </FocusTrap>
    </div>
  );
}
