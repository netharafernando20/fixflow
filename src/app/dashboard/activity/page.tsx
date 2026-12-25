import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ActivityHistory from "./activity-history";

export default async function ActivityPage() {
  const supabase = await createClient();

  // Verify authentication
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Verify administrator role
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Unable to verify your profile.");
  }

  if (profile.role !== "admin") {
    redirect("/login");
  }

  // Retrieve all activity records
  const { data: activities, error } = await supabase
    .from("activity_logs")
    .select("id, actor_id, request_id, action, details, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Unable to load activity history: ${error.message}`);
  }

  const activityList = activities ?? [];

  // Retrieve related profile IDs
  const profileIds = [
    ...new Set(
      activityList
        .map((activity) => activity.actor_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  // Retrieve related request IDs
  const requestIds = [
    ...new Set(
      activityList
        .map((activity) => activity.request_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  let profiles: { id: string; full_name: string }[] = [];

  if (profileIds.length > 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", profileIds);

    if (error) {
      throw new Error(`Unable to load activity users: ${error.message}`);
    }

    profiles = data ?? [];
  }

  let requests: {
    id: string;
    request_number: number;
    title: string;
  }[] = [];

  if (requestIds.length > 0) {
    const { data, error } = await supabase
      .from("maintenance_requests")
      .select("id, request_number, title")
      .in("id", requestIds);

    if (error) {
      throw new Error(`Unable to load related requests: ${error.message}`);
    }

    requests = data ?? [];
  }

  const profileMap = new Map(
    profiles.map((item) => [item.id, item.full_name])
  );

  const requestMap = new Map(
    requests.map((item) => [
      item.id,
      {
        number: `REQ-${String(item.request_number).padStart(4, "0")}`,
        title: item.title,
      },
    ])
  );

  const formattedActivities = activityList.map((activity) => {
    const relatedRequest = activity.request_id
      ? requestMap.get(activity.request_id)
      : null;

    return {
      id: activity.id,
      actor: activity.actor_id
        ? profileMap.get(activity.actor_id) ?? "Unknown user"
        : "System",
      action: activity.action,
      request: relatedRequest
        ? `${relatedRequest.number} · ${relatedRequest.title}`
        : "Workspace activity",
      details: activity.details,
      date: activity.created_at,
    };
  });

  return <ActivityHistory activities={formattedActivities} />;
}