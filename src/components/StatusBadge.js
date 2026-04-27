const styles = {
  Pending: "bg-amber-100 text-amber-800",
  Preparing: "bg-sky-100 text-sky-800",
  Ready: "bg-emerald-100 text-emerald-800",
  Completed: "bg-zinc-100 text-zinc-700",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || styles.Completed}`}>
      {status}
    </span>
  );
}
