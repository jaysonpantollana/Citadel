// @context: Table skeleton for landlord data tables (Properties / Tenants)
// @purpose: Renders the real table shell — same wrapper, thead classes and cell padding as
//   the loaded table — with skeleton bars per cell, so swap-in causes no column shift.
// @behavior: Header labels are the real static labels; body rows are placeholders (default 6).

import { SkeletonBox, SkeletonRegion } from "./SkeletonPrimitives";

const CELL_BARS = [
  "w-24",
  "w-36",
  "w-28",
  "w-20",
  "w-16",
  "w-24",
  "w-20",
  "w-28",
  "w-10",
];

export function TableSkeleton({
  label,
  headers,
  rows = 6,
  firstCellClassName = "p-4 pl-6 whitespace-nowrap",
}: {
  label: string;
  headers: string[];
  rows?: number;
  firstCellClassName?: string;
}) {
  return (
    <SkeletonRegion label={label}>
      <div className="overflow-x-auto w-full">
        <table className="w-full text-left border-collapse border-spacing-y-2">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50/50">
              {headers.map((h, i) => (
                <th
                  key={h}
                  className={`p-4 whitespace-nowrap text-neutral-500 font-bold text-sm ${i === 0 ? "pl-6" : ""}`}
                >
                  {h || <span className="sr-only">Actions</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr
                key={r}
                className={
                  r !== rows - 1 ? "border-b border-neutral-50" : undefined
                }
              >
                {headers.map((_, c) => (
                  <td
                    key={c}
                    className={
                      c === 0 ? firstCellClassName : "p-4 whitespace-nowrap"
                    }
                  >
                    <SkeletonBox
                      className={`h-4 rounded-md ${CELL_BARS[c % CELL_BARS.length]}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SkeletonRegion>
  );
}
