
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // Verify authentication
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

    // Verify requester role
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "requester") {
      return NextResponse.json(
        { error: "Requester access required." },
        { status: 403 }
      );
    }

    // Verify request ownership and retrieve request details
    const { data: task, error: taskError } = await supabase
      .from("maintenance_requests")
      .select("id, request_number, title, assigned_to")
      .eq("id", id)
      .eq("requester_id", user.id)
      .maybeSingle();

    if (taskError || !task) {
      return NextResponse.json(
        { error: "Request not found." },
        { status: 404 }
      );
    }

    // Validate comment
    const body = await request.json();
    const content =
      typeof body.content === "string" ? body.content.trim() : "";

    if (!content || content.length > 2000) {
      return NextResponse.json(
        { error: "Comment must contain between 1 and 2000 characters." },
        { status: 400 }
      );
    }

    // Insert comment
    const { data: comment, error: commentError } = await supabase
      .from("comments")
      .insert({
        request_id: id,
        author_id: user.id,
        content,
      })
      .select("id, request_id, author_id, content, created_at")
      .single();

    if (commentError || !comment) {
      console.error("Requester comment error:", commentError);

      return NextResponse.json(
        { error: "Unable to add your comment." },
        { status: 500 }
      );
    }

    // Record requester comment activity
    const { error: activityError } = await supabaseAdmin
      .from("activity_logs")
      .insert({
        actor_id: user.id,
        request_id: id,
        action: "requester_comment_added",
        details: {
          comment_id: comment.id,
          author_role: "requester",
        },
      });

    if (activityError) {
      console.error("Activity logging error:", activityError);
    }

    // Retrieve administrator accounts
    const { data: admins, error: adminsError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("role", "admin");

    if (adminsError) {
      console.error("Administrator lookup error:", adminsError);
    }

    const requestNumber = `REQ-${String(
      task.request_number
    ).padStart(4, "0")}`;

    const notifications = [];

    // Notify administrators
    for (const admin of admins ?? []) {
      notifications.push({
        recipient_id: admin.id,
        actor_id: user.id,
        request_id: id,
        type: "requester_comment",
        title: "New comment on a maintenance request",
        message: `${requestNumber}: A requester added a new comment to "${task.title}".`,
        link: `/dashboard/requests/${id}`,
      });
    }

    // Notify assigned technician
    if (task.assigned_to) {
      notifications.push({
        recipient_id: task.assigned_to,
        actor_id: user.id,
        request_id: id,
        type: "requester_comment",
        title: "New comment from requester",
        message: `${requestNumber}: The requester added a comment to "${task.title}".`,
        link: `/technician/requests/${id}`,
      });
    }

    // Insert notifications
    if (notifications.length > 0) {
      const { error: notificationError } = await supabaseAdmin
        .from("notifications")
        .insert(notifications);

      if (notificationError) {
        console.error(
          "Requester comment notification error:",
          notificationError
        );
      }
    }

    return NextResponse.json(
      {
        message: "Comment added successfully.",
        comment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Requester comment API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
