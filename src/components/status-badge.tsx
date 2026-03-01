import { Badge } from "@/components/ui/badge";

export const STATUSES = [
  "not_contacted",
  "requested",
  "accepted",
  "replied",
  "referred",
  "rejected",
] as const;

export const STATUS_LABELS: Record<string, string> = {
  not_contacted: "Not Contacted",
  requested: "Requested",
  accepted: "Accepted",
  replied: "Replied",
  referred: "Referred",
  rejected: "Rejected",
};

const STATUS_COLORS: Record<string, string> = {
  not_contacted: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  requested: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  accepted: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
  replied: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
  referred: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="secondary" className={STATUS_COLORS[status] || ""}>
      {STATUS_LABELS[status] || status}
    </Badge>
  );
}
