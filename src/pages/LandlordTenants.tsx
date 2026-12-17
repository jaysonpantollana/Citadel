// @context: Landlord Tenants page — full-page tenant management
// @purpose: Real booking management for the landlord's listings: admit
//           (pending -> active), reject, move out, and mark rent paid.
//           Everything persists via lib/api/bookings (set_booking_status /
//           payments); status changes notify the tenant from Postgres.
// @behavior: Pending applications sort first. Add Tenant looks up a
//           registered tenant by email and admits them directly.

import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Phone,
  Plus,
  Check,
  MoreVertical,
  UserCheck,
  UserX,
  LogOut,
} from "lucide-react";
import { AddTenantModal } from "../components/AddTenantModal";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { copyText } from "../lib/utils";
import PageHeader from "../components/ui/PageHeader";
import { TableSkeleton } from "../components/skeleton/TableSkeleton";
import {
  fetchLandlordBookings,
  setBookingPaid,
  setBookingStatus,
  type LandlordBookingRow,
} from "../lib/api/bookings";
import type { BookingStatus } from "../types/db";

const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Applying",
  approved: "Approved",
  active: "Staying",
  completed: "Moved out",
  cancelled: "Cancelled",
  rejected: "Declined",
};

const STATUS_CLASS: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  active: "bg-green-100 text-green-700",
  completed: "bg-neutral-200 text-neutral-600",
  cancelled: "bg-red-100 text-red-700",
  rejected: "bg-red-100 text-red-700",
};

interface StatusConfirm {
  bookingId: string;
  client: string;
  status: "active" | "rejected" | "completed" | "cancelled";
  title: string;
  message: string;
}

export default function LandlordTenants() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null);
  const [isAddTenantOpen, setIsAddTenantOpen] = useState(false);
  const [tenants, setTenants] = useState<LandlordBookingRow[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(true);
  const [confirmBalance, setConfirmBalance] = useState<{
    row: LandlordBookingRow;
    newStatus: string;
  } | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<StatusConfirm | null>(
    null,
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const copyToClipboard = (text: string, id: string) => {
    void copyText(text).then((ok) => {
      if (!ok) return;
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  };

  useEffect(() => {
    document.title = "Tenants | CITADEL";
  }, []);

  const loadTenants = useCallback(async () => {
    setLoadingTenants(true);
    const { data, error } = await fetchLandlordBookings();
    if (error) showToast(error, "error");
    setTenants(data);
    setLoadingTenants(false);
  }, [showToast]);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

  const propertyTags = [
    ...new Set(tenants.map((t) => t.property).filter(Boolean)),
  ];

  const scrollLeft = () =>
    scrollContainerRef.current?.scrollBy({ left: -200, behavior: "smooth" });
  const scrollRight = () =>
    scrollContainerRef.current?.scrollBy({ left: 200, behavior: "smooth" });

  const toggleBalance = (row: LandlordBookingRow) => {
    setConfirmBalance({ row, newStatus: row.paid ? "Unpaid" : "Paid" });
  };

  const confirmToggleBalance = async () => {
    if (!confirmBalance) return;
    const { row, newStatus } = confirmBalance;
    setConfirmBalance(null);
    setBusyId(row.bookingId);
    const { error } = await setBookingPaid(row, newStatus === "Paid");
    setBusyId(null);
    if (error) {
      showToast(error, "error");
      return;
    }
    showToast(`Rent marked ${newStatus}`, "success");
    void loadTenants();
  };

  const askStatus = (
    row: LandlordBookingRow,
    action: StatusConfirm["status"],
  ) => {
    setOpenMenuId(null);
    const copy: Record<StatusConfirm["status"], [string, string]> = {
      active: [
        "Admit tenant",
        `Admit ${row.client} as a tenant of ${row.property}? They will be notified and count toward occupancy.`,
      ],
      rejected: [
        "Decline application",
        `Decline ${row.client}'s application for ${row.property}? They will be notified.`,
      ],
      completed: [
        "Mark moved out",
        `Mark ${row.client} as moved out of ${row.property}? Their bed becomes available again.`,
      ],
      cancelled: [
        "Cancel booking",
        `Cancel ${row.client}'s booking for ${row.property}? They will be notified.`,
      ],
    };
    const [title, message] = copy[action];
    setConfirmStatus({
      bookingId: row.bookingId,
      client: row.client,
      status: action,
      title,
      message,
    });
  };

  const confirmStatusAction = async () => {
    if (!confirmStatus) return;
    const { bookingId, status } = confirmStatus;
    setConfirmStatus(null);
    setBusyId(bookingId);
    const { error } = await setBookingStatus(bookingId, status);
    setBusyId(null);
    if (error) {
      showToast(error, "error");
      return;
    }
    showToast(
      status === "active"
        ? "Tenant admitted"
        : status === "rejected"
          ? "Application declined"
          : status === "completed"
            ? "Tenant marked as moved out"
            : "Booking cancelled",
      "success",
    );
    void loadTenants();
  };

  const filteredTenants = selectedProperty
    ? tenants.filter((t) => t.property === selectedProperty)
    : tenants;

  return (
    <div className="h-dvh flex flex-col bg-grouped">
      <PageHeader
        title="Tenants"
        className="relative shrink-0"
        onBack={() => navigate("/profile")}
        backAriaLabel="Back to profile"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="relative flex items-center flex-1 min-w-0">
              <button
                onClick={scrollLeft}
                aria-label="Scroll properties left"
                className="absolute left-0 z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white/90 border border-neutral-200 shadow-sm bg-neutral-50 transition-colors text-neutral-600"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={scrollRight}
                aria-label="Scroll properties right"
                className="absolute right-0 z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white/90 border border-neutral-200 shadow-sm bg-neutral-50 transition-colors text-neutral-600"
              >
                <ChevronRight size={16} />
              </button>
              <div
                ref={scrollContainerRef}
                className="flex items-center gap-2 overflow-x-auto flex-nowrap no-scrollbar px-10"
              >
                <button
                  onClick={() => setSelectedProperty(null)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors shrink-0 ${
                    selectedProperty === null
                      ? "bg-[#17294F] text-white"
                      : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  All Properties
                </button>
                {propertyTags.map((prop) => (
                  <button
                    key={prop}
                    onClick={() => setSelectedProperty(prop)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors shrink-0 ${
                      selectedProperty === prop
                        ? "bg-[#17294F] text-white"
                        : "bg-neutral-200 text-neutral-600"
                    }`}
                  >
                    {prop}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => setIsAddTenantOpen(true)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-[#17294F] text-white text-sm font-bold rounded-full hover:bg-[#1a3058] transition-colors shrink-0 cursor-pointer"
            >
              <Plus size={16} />
              Add Tenant
            </button>
          </div>

          {loadingTenants ? (
            <TableSkeleton
              label="tenants"
              headers={[
                "Client",
                "Room No.",
                "Property",
                "Status",
                "Move-in",
                "Phone",
                "Balance",
                "",
              ]}
            />
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse border-spacing-y-2">
                <thead>
                  <tr className="border-b border-neutral-100 bg-neutral-50/50">
                    <th className="p-4 pl-6 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Client
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Room No.
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Property
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Status
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Move-in
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Phone
                    </th>
                    <th className="p-4 whitespace-nowrap text-neutral-500 font-bold text-sm">
                      Balance
                    </th>
                    <th className="p-4 pr-6">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTenants.length > 0 ? (
                    filteredTenants.map((tenant, index) => (
                      <tr
                        key={tenant.bookingId}
                        className={`${index !== filteredTenants.length - 1 ? "border-b border-neutral-50" : ""} hover:bg-neutral-50/50 transition-colors`}
                      >
                        <td className="p-4 pl-6 whitespace-nowrap font-bold text-[#0A2B4E]">
                          {tenant.client}
                        </td>
                        <td className="p-4 whitespace-nowrap text-neutral-500 font-bold">
                          {tenant.room}
                        </td>
                        <td className="p-4 whitespace-nowrap text-neutral-500 font-medium">
                          {tenant.property}
                        </td>
                        <td className="p-4 whitespace-nowrap">
                          <span
                            className={`px-2 py-1 rounded text-xs font-bold ${STATUS_CLASS[tenant.status]}`}
                          >
                            {STATUS_LABEL[tenant.status]}
                          </span>
                        </td>
                        <td className="p-4 whitespace-nowrap text-neutral-500 font-medium">
                          {tenant.moveInDate}
                        </td>
                        <td className="p-4 whitespace-nowrap text-neutral-500 font-medium">
                          {tenant.phone ? (
                            <span className="flex items-center gap-1.5">
                              <Phone size={14} className="text-neutral-400" />
                              {tenant.phone}
                              <button
                                onClick={() =>
                                  copyToClipboard(
                                    tenant.phone,
                                    `phone-${tenant.bookingId}`,
                                  )
                                }
                                className="p-1 hover:bg-neutral-100 rounded transition-colors text-neutral-400 hover:text-neutral-600"
                                aria-label={`Copy ${tenant.client}'s phone number`}
                              >
                                {copiedId === `phone-${tenant.bookingId}` ? (
                                  <Check size={16} className="text-green-500" />
                                ) : (
                                  <Copy size={16} />
                                )}
                              </button>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="p-4 whitespace-nowrap text-neutral-500 font-medium">
                          <button
                            onClick={() => toggleBalance(tenant)}
                            disabled={busyId === tenant.bookingId}
                            className={`px-2 py-1 rounded text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                              tenant.paid
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : "bg-red-100 text-red-700 hover:bg-red-200"
                            }`}
                          >
                            {tenant.paid ? "Paid" : "Unpaid"}
                          </button>
                        </td>
                        <td className="p-4 pr-6 whitespace-nowrap relative text-neutral-400">
                          <button
                            onClick={() =>
                              setOpenMenuId(
                                openMenuId === tenant.bookingId
                                  ? null
                                  : tenant.bookingId,
                              )
                            }
                            disabled={busyId === tenant.bookingId}
                            className="p-1.5 rounded hover:text-[#17294F] hover:bg-neutral-100 transition-colors disabled:opacity-50"
                            aria-label={`Actions for ${tenant.client}`}
                            aria-haspopup="menu"
                            aria-expanded={openMenuId === tenant.bookingId}
                          >
                            <MoreVertical size={16} />
                          </button>
                          {openMenuId === tenant.bookingId && (
                            <>
                              <div
                                className="fixed inset-0 z-10"
                                onClick={() => setOpenMenuId(null)}
                              />
                              <div
                                role="menu"
                                className="absolute right-0 top-full mt-1 z-20 min-w-44 bg-white border border-neutral-200 rounded-lg shadow-lg py-1"
                              >
                                {(tenant.status === "pending" ||
                                  tenant.status === "approved") && (
                                  <button
                                    role="menuitem"
                                    onClick={() => askStatus(tenant, "active")}
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-50 hover:text-[#17294F] transition-colors cursor-pointer"
                                  >
                                    <UserCheck size={14} />
                                    Admit tenant
                                  </button>
                                )}
                                {tenant.status === "pending" && (
                                  <button
                                    role="menuitem"
                                    onClick={() =>
                                      askStatus(tenant, "rejected")
                                    }
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                  >
                                    <UserX size={14} />
                                    Decline application
                                  </button>
                                )}
                                {tenant.status === "active" && (
                                  <button
                                    role="menuitem"
                                    onClick={() =>
                                      askStatus(tenant, "completed")
                                    }
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-50 hover:text-[#17294F] transition-colors cursor-pointer"
                                  >
                                    <LogOut size={14} />
                                    Mark moved out
                                  </button>
                                )}
                                {(tenant.status === "pending" ||
                                  tenant.status === "approved" ||
                                  tenant.status === "active") && (
                                  <button
                                    role="menuitem"
                                    onClick={() =>
                                      askStatus(tenant, "cancelled")
                                    }
                                    className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                  >
                                    <UserX size={14} />
                                    Cancel booking
                                  </button>
                                )}
                                {tenant.status === "completed" ||
                                tenant.status === "cancelled" ||
                                tenant.status === "rejected" ? (
                                  <span className="block px-3 py-2 text-xs text-neutral-400">
                                    No actions — booking ended
                                  </span>
                                ) : null}
                              </div>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-8 text-center text-neutral-400 font-medium"
                      >
                        No tenants found for this property
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AddTenantModal
        isOpen={isAddTenantOpen}
        onClose={() => setIsAddTenantOpen(false)}
        onSuccess={() => void loadTenants()}
      />
      <ConfirmDialog
        isOpen={!!confirmBalance}
        onClose={() => setConfirmBalance(null)}
        onConfirm={() => void confirmToggleBalance()}
        title="Update Balance"
        message={`Are you sure you want to change this tenant's balance to ${confirmBalance?.newStatus}?`}
      />
      <ConfirmDialog
        isOpen={!!confirmStatus}
        onClose={() => setConfirmStatus(null)}
        onConfirm={() => void confirmStatusAction()}
        title={confirmStatus?.title ?? "Confirm"}
        message={confirmStatus?.message ?? ""}
      />
    </div>
  );
}
