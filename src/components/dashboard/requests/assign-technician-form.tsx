
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, Loader2 } from "lucide-react";

type Technician = {
  id: string;
  full_name: string;
  email: string;
};

type Props = {
  requestId: string;
  assignedTo: string | null;
  technicians: Technician[];
};

export default function AssignTechnicianForm({
  requestId,
  assignedTo,
  technicians,
}: Props) {
  const router = useRouter();

  const [selectedId, setSelectedId] = useState(assignedTo ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleAssign() {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/admin/requests/${requestId}/assign`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            technicianId: selectedId || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Assignment failed.");
      }

      setMessage(result.message);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <UserRound size={17} />
        Assign or Reassign Technician
      </label>

      <select
        value={selectedId}
        onChange={(event) => setSelectedId(event.target.value)}
        disabled={loading}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
      >
        <option value="">Unassigned</option>

        {technicians.map((technician) => (
          <option key={technician.id} value={technician.id}>
            {technician.full_name} — {technician.email}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={handleAssign}
        disabled={loading || selectedId === (assignedTo ?? "")}
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading && <Loader2 size={16} className="animate-spin" />}
        {loading ? "Saving..." : "Save Assignment"}
      </button>

      {message && (
        <p className="mt-3 text-sm text-emerald-600">{message}</p>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
