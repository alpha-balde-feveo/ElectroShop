import type { Order } from "../types";
import { STATUS_DOT, STATUS_LABELS } from "./statusLabels";

export function StatusBadge({ status }: { status: Order["status"] }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-card-2 px-2.5 py-1 text-xs font-semibold text-app">
      <span className={`h-2 w-2 rounded-full ${STATUS_DOT[status]}`} />
      {STATUS_LABELS[status]}
    </span>
  );
}
