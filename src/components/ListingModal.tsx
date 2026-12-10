// @context: Listing modal — landlord profile and contact
// @purpose: Shows landlord info (from the listing's owner profile) and "Contact Owner" button
// @behavior: Replaces calendar with landlord profile section
// @dependencies: lucide-react, HostInfo type

import React from 'react';
import { X, Star, BadgeCheck, MessageCircle } from 'lucide-react';
import { HostInfo } from '../types';
import { FocusTrap } from './ui/FocusTrap';

interface ListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  host?: HostInfo;
  onAuthRequired?: () => void;
  onContactOwner?: () => void;
}

export const ListingModal: React.FC<ListingModalProps> = ({
  isOpen,
  onClose,
  host,
  onAuthRequired,
  onContactOwner,
}) => {
  if (!isOpen) return null;

  const handleContact = () => {
    if (onAuthRequired) {
      onAuthRequired();
      return;
    }
    onContactOwner?.();
    onClose();
  };

  const landlord = host;

  if (!landlord) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        <FocusTrap
          onClose={onClose}
          ariaLabel="Landlord Profile"
          className="relative bg-white w-full max-w-[380px] md:max-w-[460px] rounded-2xl md:rounded-[2rem] shadow-2xl overflow-hidden p-5 md:p-7"
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl md:text-2xl font-extrabold text-[#17294F]">Landlord Profile</h2>
            <button
              onClick={onClose}
              className="p-2 bg-neutral-100 rounded-full transition-colors"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>
          <p className="text-neutral-500 text-sm">
            Landlord information isn&rsquo;t available for this listing yet.
          </p>
        </FocusTrap>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />

      <FocusTrap
        onClose={onClose}
        ariaLabel="Landlord Profile"
        className="relative bg-white w-full max-w-[380px] md:max-w-[460px] rounded-2xl md:rounded-[2rem] shadow-2xl overflow-hidden p-5 md:p-7 max-h-[85vh] overflow-y-auto"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl md:text-2xl font-extrabold text-[#17294F]">Landlord Profile</h2>
          <button
            onClick={onClose}
            className="p-2 bg-neutral-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Landlord Info */}
        <div className="flex items-center gap-4 mb-5">
          {landlord.image ? (
          <img
            src={landlord.image}
            alt={landlord.name}
            loading="lazy"
            decoding="async"
            className="w-16 h-16 rounded-full object-cover ring-4 ring-neutral-100"
          />
          ) : (
            <div className="w-16 h-16 rounded-full bg-neutral-100 ring-4 ring-neutral-100 flex items-center justify-center text-xl font-bold text-[#17294F]">
              {landlord.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h3 className="text-lg font-bold text-[#17294F] flex items-center gap-1.5">
              {landlord.name} <BadgeCheck size={16} className="text-[#2252D6]" />
            </h3>
            <p className="text-xs text-neutral-500 font-medium">Landlord</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5 py-4 border-y border-neutral-100">
          <div className="text-center">
            <div className="font-bold text-lg text-[#17294F] flex items-center justify-center gap-1">
              {landlord.rating} <Star size={12} className="fill-[#17294F] text-[#17294F]" />
            </div>
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Rating</span>
          </div>
          <div className="text-center border-x border-neutral-100">
            <div className="font-bold text-lg text-[#17294F]">{landlord.reviews}</div>
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Reviews</span>
          </div>
          <div className="text-center">
            <div className="font-bold text-lg text-[#17294F]">{landlord.tenantCount || 0}</div>
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Tenants</span>
          </div>
        </div>

        {/* Contact Button */}
        <button
          onClick={handleContact}
          className="w-full py-3 bg-[#17294F] text-white text-sm font-bold rounded-xl shadow-lg hover:bg-[#1e3566] transition flex items-center justify-center gap-2"
        >
          <MessageCircle size={18} />
          Contact Owner
        </button>
      </FocusTrap>
    </div>
  );
};
