
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // Verify authentication.
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    // Verify technician role.
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "technician") {
      return NextResponse.json(
        { error: "Technician access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const newStatus = body.status;

    if (!["In Progress", "Resolved"].includes(newStatus)) {
      return NextResponse.json(
        { error: "Invalid status selection." },
        { status: 400 }
      );
    }

    // Verify task assignment and retrieve requester details.
    const { data: task, error: taskError } = await supabase
      .from("maintenance_requests")
      .select(
        "id, request_number, title, requester_id, status"
      )
      .eq("id", id)
      .eq("assigned_to", user.id)
      .maybeSingle();

    if (taskError || !task) {
      return NextResponse.json(
        { error: "Assigned task not found." },
        { status: 404 }
      );
    }

    // Enforce valid status transitions.
    const validTransition =
      (task.status === "Pending" && newStatus === "In Progress") ||
      (task.status === "In Progress" && newStatus === "Resolved");

    if (!validTransition) {
      return NextResponse.json(
        { error: "This status transition is not allowed." },
        { status: 400 }
      );
    }

    // Update task status.
    const { data: updatedTask, error: updateError } =
  await supabaseAdmin
    .from("maintenance_requests")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
        resolved_at:
          newStatus === "Resolved" ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .eq("assigned_to", user.id)
      .select("id, status, updated_at, resolved_at")
      .single();

    if (updateError || !updatedTask) {
      console.error("Task status update error:", updateError);

      return NextResponse.json(
        { error: "Unable to update task status." },
        { status: 500 }
      );
    }

    // Record activity.
    const { error: activityError } = await supabaseAdmin
      .from("activity_logs")
      .insert({
        actor_id: user.id,
        request_id: id,
        action: "technician_status_changed",
        details: {
          previous_status: task.status,
          new_status: updatedTask.status,
          technician_id: user.id,
        },
      });

    if (activityError) {
      console.error("Activity logging error:", activityError);
    }

    // Notify requester.
    const requestNumber = `REQ-${String(
      task.request_number
    ).padStart(4, "0")}`;

    const { error: notificationError } = await supabaseAdmin
      .from("notifications")
      .insert({
        recipient_id: task.requester_id,
        actor_id: user.id,
        request_id: id,
        type: "request_status_changed",
        title: "Maintenance request status updated",
        message: `${requestNumber}: Your request is now ${newStatus}.`,
        link: `/requester/requests/${id}`,
      });

    if (notificationError) {
      console.error(
        "Requester status notification error:",
        notificationError
      );
    }

    return NextResponse.json({
      message: "Task status updated successfully.",
      task: updatedTask,
    });
  } catch (error) {
    console.error("Technician status API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
