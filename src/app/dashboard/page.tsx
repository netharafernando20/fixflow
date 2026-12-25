
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardOverview from "@/components/dashboard/dashboard-overview";

export default async function DashboardPage() {
  const supabase = await createClient();

  // 1. Verify the authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // 2. Load the user's profile and verify Admin access
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to load your FixFlow profile.");
  }

  if (profile.role !== "admin") {
    redirect("/login");
  }

  // 3. Retrieve live request statistics
  const [
    totalResult,
    pendingResult,
    inProgressResult,
    resolvedResult,
    urgentResult,
  ] = await Promise.all([
    supabase
      .from("maintenance_requests")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("maintenance_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "Pending"),

    supabase
      .from("maintenance_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "In Progress"),

    supabase
      .from("maintenance_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "Resolved"),
    supabase
  .from("maintenance_requests")
  .select("id", { count: "exact", head: true })
  .eq("priority", "Urgent"),
  ]);

  const countResults = [
    totalResult,
    pendingResult,
    inProgressResult,
    resolvedResult,
    urgentResult
  ];

  const countError = countResults.find((result) => result.error);

  if (countError?.error) {
    throw new Error(`Dashboard statistics error: ${countError.error.message}`);
  }

  // 4. Retrieve the five most recent maintenance requests
  const { data: recentRequests, error: requestsError } = await supabase
    .from("maintenance_requests")
    .select(
      "id, request_number, title, category, priority, status, requester_id, assigned_to, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(5);

  if (requestsError) {
    throw new Error(`Recent requests error: ${requestsError.message}`);
  }
  // 5. Retrieve recent activity logs
const { data: recentActivities, error: activitiesError } = await supabase
  .from("activity_logs")
  .select("id, actor_id, request_id, action, created_at")
  .order("created_at", { ascending: false })
  .limit(3);

if (activitiesError) {
  throw new Error(`Recent activity error: ${activitiesError.message}`);
}

  // 5. Retrieve requester and technician names
  const profileIds = [
  ...new Set(
    [
      ...(recentRequests ?? []).flatMap((request) => [
        request.requester_id,
        request.assigned_to,
      ]),
      ...(recentActivities ?? []).map((activity) => activity.actor_id),
    ].filter((id): id is string => Boolean(id))
  ),
];
  let relatedProfiles: { id: string; full_name: string }[] = [];

  if (profileIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", profileIds);

    if (error) {
      throw new Error(`Profile lookup error: ${error.message}`);
    }

    relatedProfiles = data ?? [];
  }

  const profileMap = new Map(
    relatedProfiles.map((item) => [item.id, item.full_name])
  );
  // Retrieve maintenance requests referenced by activity logs
const activityRequestIds = [
  ...new Set(
    (recentActivities ?? [])
      .map((activity) => activity.request_id)
      .filter((id): id is string => Boolean(id))
  ),
];

let activityRequests: {
  id: string;
  request_number: number;
  title: string;
}[] = [];

if (activityRequestIds.length > 0) {
  const { data, error } = await supabase
    .from("maintenance_requests")
    .select("id, request_number, title")
    .in("id", activityRequestIds);

  if (error) {
    throw new Error(`Activity request lookup error: ${error.message}`);
  }

  activityRequests = data ?? [];
}

const activityRequestMap = new Map(
  activityRequests.map((request) => [
    request.id,
    {
      number: `REQ-${String(request.request_number).padStart(4, "0")}`,
      title: request.title,
    },
  ])
);

  // 6. Prepare dashboard data
  const dashboardData = {
    profile: {
      fullName: profile.full_name,
      email: profile.email,
    },

    stats: {
      total: totalResult.count ?? 0,
      pending: pendingResult.count ?? 0,
      inProgress: inProgressResult.count ?? 0,
      resolved: resolvedResult.count ?? 0,
    },

    urgentRequests: urgentResult.count ?? 0,

    activities: (recentActivities ?? []).map((activity, index) => {
  const name = activity.actor_id
    ? profileMap.get(activity.actor_id) ?? "Unknown user"
    : "System";

  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const relatedRequest = activity.request_id
    ? activityRequestMap.get(activity.request_id)
    : null;

  return {
    name,
    action: activity.action,
    detail: relatedRequest
      ? `${relatedRequest.number} · ${relatedRequest.title}`
      : "Workspace activity",
    time: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(activity.created_at)),
    initials,
    color: [
      "bg-blue-100 text-blue-700",
      "bg-pink-100 text-pink-700",
      "bg-emerald-100 text-emerald-700",
    ][index % 3],
  };
}),

    requests: (recentRequests ?? []).map((request) => ({
      id: `REQ-${String(request.request_number).padStart(4, "0")}`,
      title: request.title,
      category: request.category,
      requester:
        profileMap.get(request.requester_id) ?? "Unknown requester",
      technician: request.assigned_to
        ? profileMap.get(request.assigned_to) ?? "Unknown technician"
        : "Not assigned",
      priority: request.priority,
      status: request.status,
      date: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }).format(new Date(request.created_at)),
    })),
  };

  return <DashboardOverview dashboardData={dashboardData} />;
}
