import { BadgeCheck, Trash2, X } from "lucide-react";
import type { Review } from "../../types";

export function SelectedReviewModal({
  selectedReview,
  isLandlord,
  onCloseReview,
  onRequestDelete,
}: {
  selectedReview: Review | null;
  isLandlord: boolean;
  onCloseReview: () => void;
  onRequestDelete: (reviewId: string) => void;
}) {
  if (!selectedReview) return null;
  return (
    <>
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4"
          onClick={() => onCloseReview()}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-lg shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-3">
                <img
                  src={selectedReview.userImage}
                  loading="lazy"
                  className="w-12 h-12 rounded-full object-cover bg-neutral-100 ring-2 ring-white shadow-sm"
                  alt={selectedReview.userName}
                />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[17px] font-semibold leading-[1.2] tracking-[-0.01em] text-neutral-900">
                      {selectedReview.userName}
                    </span>
                    <BadgeCheck size={18} className="text-[#17294F]" />
                  </div>
                  <span className="text-[13px] font-normal leading-[1.3] text-neutral-500 mt-0.5">
                    @
                    {selectedReview.userName.toLowerCase().replace(/\s+/g, "_")}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isLandlord && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDelete(selectedReview.id);
                    }}
                    className="p-2 text-neutral-400 text-red-500 bg-red-50 rounded-full transition-colors focus:outline-none cursor-pointer"
                    aria-label="Delete review"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseReview();
                  }}
                  className="p-2 bg-neutral-200 rounded-full transition-colors focus:outline-none"
                >
                  <X size={20} className="text-neutral-600" />
                </button>
              </div>
            </div>

            <p className="text-[17px] leading-[1.45] text-neutral-800">
              {selectedReview.comment}
            </p>

            <div className="mt-8 text-[13px] font-normal text-neutral-500">
              {selectedReview.date}
            </div>
          </div>
        </div>
    </>
  );
}

export function DeleteReviewModal({
  reviewToDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  reviewToDelete: string | null;
  onCancelDelete: () => void;
  onConfirmDelete: (reviewId: string) => void;
}) {
  if (!reviewToDelete) return null;
  return (
    <>
        <div
          className="fixed inset-0 z-200 flex items-center justify-center bg-black/60 p-4"
          onClick={() => onCancelDelete()}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[17px] font-semibold leading-tight tracking-[-0.01em] text-neutral-900 mb-2">
              Delete review?
            </h3>
            <p className="text-[15px] leading-[1.45] text-neutral-500 mb-6">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => onCancelDelete()}
                className="flex-1 px-4 py-2.5 border border-neutral-200 rounded-xl font-semibold text-neutral-700 bg-neutral-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => onConfirmDelete(reviewToDelete)}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl font-semibold transition cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
    </>
  );
}
