import type { MapsListing } from "./types";

/** Escape user/DB text interpolated into marker popup HTML (setHTML). */
export function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c]!,
  );
}

/** DOM element for a listing map pin (red Google-style pin, keyboard-focusable). */
export function buildMarkerElement(listing: MapsListing): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "custom-marker";
  el.setAttribute("tabindex", "0");
  el.setAttribute("role", "button");
  el.setAttribute(
    "aria-label",
    `${listing.title} - ₱${listing.price.toLocaleString()}/month`,
  );
  el.innerHTML = `
    <div class="marker-pin" style="cursor: pointer; display: flex; align-items: center; justify-content: center;">
      <svg width="30" height="39" viewBox="0 0 26 34" fill="none" aria-hidden="true">
        <path d="M13 0C5.8 0 0 5.8 0 13c0 2.5 1 4.8 2.6 6.5L13 34l10.4-14.5C24 17.8 25 15.5 25 13 25 5.8 20.2 0 13 0z" fill="#ff3b30" stroke="rgba(255,255,255,0.9)" stroke-width="1.2"/>
        <circle cx="13" cy="11.5" r="4.25" fill="#fff"/>
      </svg>
    </div>
  `;
  return el;
}

/** HTML for the listing preview popup shown when a pin is selected. */
export function buildPopupHtml(listing: MapsListing): string {
  const popupImage = listing.image
    ? `<img src="${escapeHtml(listing.image)}" alt="${escapeHtml(listing.title)}" onerror="this.style.display='none'" style="width: 100%; height: 104px; object-fit: cover; background: #f5f5f7; display: block;" />`
    : `<div style="width: 100%; height: 104px; background: #f5f5f7; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 500; color: #86868b;">No photo</div>`;
  return `
    <div role="button" tabindex="0" aria-label="View details for ${escapeHtml(listing.title)}" style="background: white; border-radius: 18px; overflow: hidden; box-shadow: 0 0 2px rgba(0,0,0,0.08), 0 0 32px rgba(0,0,0,0.18); width: 220px; cursor: pointer; font-family: inherit;">
      ${popupImage}
      <div style="padding: 12px 14px 14px;">
        <div style="font-size: 15px; line-height: 1.25; font-weight: 600; letter-spacing: -0.01em; color: #1d1d1f; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(listing.title)}</div>
        <div style="font-size: 12px; line-height: 1.35; color: #6e6e73; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(listing.location)}</div>
        <div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 10px;">
          <span style="font-size: 15px; font-weight: 700; letter-spacing: -0.01em; color: #17294F;">₱${listing.price.toLocaleString()}<span style="font-weight: 400; color: #6e6e73; font-size: 12px;"> /month</span></span>
          ${listing.rating > 0 ? `<span style="font-size: 12px; font-weight: 600; color: #1d1d1f;">★ ${listing.rating.toFixed(2)}</span>` : ""}
        </div>
        <div style="font-size: 12px; font-weight: 600; color: #17294F; margin-top: 8px;">View details ›</div>
      </div>
    </div>
  `;
}
