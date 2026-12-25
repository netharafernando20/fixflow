
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, UserRound, Save } from "lucide-react";

type UserProfile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  created_at: string;
};

const ROLE_OPTIONS = [
  { value: "admin", label: "Administrator" },
  { value: "technician", label: "Technician" },
  { value: "requester", label: "Requester" },
];

export default function UsersTable({
  users,
}: {
  users: UserProfile[];
}) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.full_name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const roleStyles: Record<string, string> = {
    admin: "bg-violet-50 text-violet-700",
    technician: "bg-emerald-50 text-emerald-700",
    requester: "bg-blue-50 text-blue-700",
  };

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }).format(new Date(date));

  async function updateRole(user: UserProfile) {
    const newRole = selectedRoles[user.id] ?? user.role;

    if (newRole === user.role) return;

    const confirmed = window.confirm(
      `Change ${user.full_name}'s role to ${newRole}?`
    );

    if (!confirmed) return;

    setSavingId(user.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role: newRole }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update user role.");
      }

      setMessage(`${user.full_name}'s role was updated successfully.`);

      setSelectedRoles((previous) => {
        const updated = { ...previous };
        delete updated[user.id];
        return updated;
      });

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="font-semibold text-slate-900">
          Registered Users
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Search, filter and manage all registered FixFlow users.
        </p>
      </div>

      <div className="space-y-4 border-b border-slate-100 p-5">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: "all", label: "All Users" },
            { value: "admin", label: "Administrators" },
            { value: "technician", label: "Technicians" },
            { value: "requester", label: "Requesters" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setRoleFilter(option.value)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                roleFilter === option.value
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Showing {filteredUsers.length} of {users.length} users
        </p>

        {message && (
          <p className="text-sm text-emerald-600">{message}</p>
        )}

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[950px] text-left">
          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-4">User</th>
              <th className="px-5 py-4">Email</th>
              <th className="px-5 py-4">Current Role</th>
              <th className="px-5 py-4">Change Role</th>
              <th className="px-5 py-4">Joined</th>
              <th className="px-5 py-4">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const selectedRole =
                  selectedRoles[user.id] ?? user.role;

                const hasChanged = selectedRole !== user.role;

                return (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                          <UserRound size={19} />
                        </div>
                        <span className="text-sm font-semibold text-slate-800">
                          {user.full_name}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {user.email}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          roleStyles[user.role] ??
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {user.role.charAt(0).toUpperCase() +
                          user.role.slice(1)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        value={selectedRole}
                        onChange={(event) =>
                          setSelectedRoles((previous) => ({
                            ...previous,
                            [user.id]: event.target.value,
                          }))
                        }
                        disabled={savingId !== null}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                      >
                        {ROLE_OPTIONS.map((option) => (
                          <option
                            key={option.value}
                            value={option.value}
                          >
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {formatDate(user.created_at)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => updateRole(user)}
                        disabled={!hasChanged || savingId !== null}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Save size={14} />
                        {savingId === user.id ? "Saving..." : "Save Role"}
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <Users
                    size={38}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="font-semibold text-slate-700">
                    No matching users found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Try another search or role filter.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
