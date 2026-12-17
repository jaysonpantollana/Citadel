// @context: Add Tenant modal — admit a registered tenant to a room
// @purpose: Landlord picks one of their own rooms, finds a registered
//           tenant account by email (landlord_find_tenant RPC), and
//           admits them (landlord_add_tenant RPC). The tenant gets a
//           notification from the booking trigger; no fake rows.

import React, { useEffect, useState } from "react";
import { Mail, Home, CalendarDays, Loader2, Search, Check } from "lucide-react";
import { Modal } from "./ui/Modal";
import { useToast } from "./ToastProvider";
import {
  addTenantToRoom,
  fetchLandlordRooms,
  findTenantByEmail,
  type LandlordRoomOption,
} from "../lib/api/bookings";

interface AddTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AddTenantModal({
  isOpen,
  onClose,
  onSuccess,
}: AddTenantModalProps) {
  const { showToast } = useToast();
  const [rooms, setRooms] = useState<LandlordRoomOption[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [email, setEmail] = useState("");
  const [foundTenant, setFoundTenant] = useState<{
    id: string;
    full_name: string;
    phone: string | null;
  } | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [moveInDate, setMoveInDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [durationMonths, setDurationMonths] = useState("6");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setLoadingRooms(true);
    let cancelled = false;
    void (async () => {
      const { data, error } = await fetchLandlordRooms();
      if (cancelled) return;
      setRooms(data);
      setRoomId(data[0]?.roomId ?? "");
      setLoadingRooms(false);
      if (error) showToast(error, "error");
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, showToast]);

  const resetForm = () => {
    setRoomId("");
    setEmail("");
    setFoundTenant(null);
    setMoveInDate(new Date().toISOString().slice(0, 10));
    setDurationMonths("6");
    setErrors({});
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose();
  };

  const handleLookup = async () => {
    setErrors((prev) => ({ ...prev, email: "" }));
    if (!email.includes("@")) {
      setErrors((prev) => ({
        ...prev,
        email: "Enter the tenant's registered email address",
      }));
      return;
    }
    setLookingUp(true);
    const { data, error } = await findTenantByEmail(email);
    setLookingUp(false);
    if (error) {
      setErrors((prev) => ({ ...prev, email: error }));
      return;
    }
    if (!data) {
      setFoundTenant(null);
      setErrors((prev) => ({
        ...prev,
        email:
          "No tenant account found with this email. Ask them to sign up first.",
      }));
      return;
    }
    setFoundTenant(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!roomId) nextErrors.room = "Pick a room from your listings";
    if (!foundTenant) nextErrors.email = "Look up the tenant first";
    if (!moveInDate) nextErrors.moveIn = "Move-in date is required";
    const months = parseInt(durationMonths, 10);
    if (!Number.isInteger(months) || months < 1 || months > 24) {
      nextErrors.duration = "Duration must be 1–24 months";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !foundTenant) return;

    setIsSubmitting(true);
    const { error } = await addTenantToRoom({
      roomId,
      tenantId: foundTenant.id,
      moveInDate,
      durationMonths: months,
    });
    setIsSubmitting(false);
    if (error) {
      showToast(error, "error");
      return;
    }
    showToast(`${foundTenant.full_name} admitted as a tenant`, "success");
    resetForm();
    onSuccess?.();
    onClose();
  };

  const inputClass = (field: string) =>
    `w-full px-4 py-3 pl-11 rounded-xl border text-base font-medium transition-colors outline-none ${
      errors[field]
        ? "border-red-400 bg-red-50 text-red-700 focus:ring-2 focus:ring-red-200"
        : "border-neutral-200 bg-neutral-50 text-neutral-800 focus:ring-2 focus:ring-[#17294F]/20 focus:border-[#17294F]"
    }`;

  const iconClass = (field: string) =>
    `absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${
      errors[field] ? "text-red-400" : "text-neutral-400"
    }`;

  const selectedRoom = rooms.find((r) => r.roomId === roomId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Tenant"
      description="Admit a registered CITADEL tenant to one of your rooms"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <div className="relative">
            <Home className={iconClass("room")} />
            <select
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              disabled={loadingRooms}
              className={`${inputClass("room")} appearance-none disabled:opacity-60`}
              aria-label="Property and room"
            >
              {rooms.length === 0 && (
                <option value="">
                  {loadingRooms
                    ? "Loading your rooms…"
                    : "No rooms yet — add a listing first"}
                </option>
              )}
              {rooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.propertyTitle} — {r.roomName} (₱
                  {r.monthlyPrice.toLocaleString()}/mo,{" "}
                  {r.capacity - r.occupiedCount} bed
                  {r.capacity - r.occupiedCount === 1 ? "" : "s"} free)
                </option>
              ))}
            </select>
          </div>
          {errors.room && (
            <p className="mt-1 text-xs text-red-500 font-medium">
              {errors.room}
            </p>
          )}
          {selectedRoom &&
            selectedRoom.capacity - selectedRoom.occupiedCount <= 0 && (
              <p className="mt-1 text-xs text-amber-600 font-medium">
                This room is full — admitting will be rejected by the server.
              </p>
            )}
        </div>

        <div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Mail className={iconClass("email")} />
              <input
                type="email"
                placeholder="Tenant's registered email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFoundTenant(null);
                }}
                className={inputClass("email")}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleLookup()}
              disabled={lookingUp}
              className="flex items-center gap-1.5 px-4 rounded-xl bg-neutral-100 text-sm font-bold text-[#17294F] hover:bg-neutral-200 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {lookingUp ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              Find
            </button>
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-red-500 font-medium">
              {errors.email}
            </p>
          )}
          {foundTenant && (
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-green-700">
              <Check size={16} />
              {foundTenant.full_name}
              {foundTenant.phone ? ` · ${foundTenant.phone}` : ""}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="relative">
              <CalendarDays className={iconClass("moveIn")} />
              <input
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className={inputClass("moveIn")}
                aria-label="Move-in date"
              />
            </div>
            {errors.moveIn && (
              <p className="mt-1 text-xs text-red-500 font-medium">
                {errors.moveIn}
              </p>
            )}
          </div>
          <div>
            <input
              type="number"
              min={1}
              max={24}
              value={durationMonths}
              onChange={(e) => setDurationMonths(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-neutral-50 text-base font-medium text-neutral-800 outline-none focus:ring-2 focus:ring-[#17294F]/20 focus:border-[#17294F] transition-colors"
              aria-label="Duration in months"
              placeholder="Months"
            />
            {errors.duration && (
              <p className="mt-1 text-xs text-red-500 font-medium">
                {errors.duration}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex-1 px-4 py-3 rounded-xl border border-neutral-200 text-sm font-bold text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !foundTenant}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#17294F] text-white text-sm font-bold hover:bg-[#1a3058] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Admitting…
              </>
            ) : (
              "Admit Tenant"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
