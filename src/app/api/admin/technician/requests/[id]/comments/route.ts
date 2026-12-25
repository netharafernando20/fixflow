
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

    // Validate comment content.
    const body = await request.json();
    const content =
      typeof body.content === "string" ? body.content.trim() : "";

    if (!content || content.length > 2000) {
      return NextResponse.json(
        { error: "Comment must contain between 1 and 2000 characters." },
        { status: 400 }
      );
    }

    // Verify task assignment and retrieve requester information.
    const { data: task, error: taskError } = await supabase
      .from("maintenance_requests")
      .select("id, request_number, title, requester_id")
      .eq("id", id)
      .eq("assigned_to", user.id)
      .maybeSingle();

    if (taskError || !task) {
      return NextResponse.json(
        { error: "Assigned task not found." },
        { status: 404 }
      );
    }

    // Save work note.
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
      console.error("Comment creation error:", commentError);

      return NextResponse.json(
        { error: "Unable to save work note." },
        { status: 500 }
      );
    }

    // Record activity.
    const { error: activityError } = await supabaseAdmin
      .from("activity_logs")
      .insert({
        actor_id: user.id,
        request_id: id,
        action: "work_note_added",
        details: {
          comment_id: comment.id,
          author_role: "technician",
        },
      });

    if (activityError) {
      console.error("Work note activity log error:", activityError);
    }

    // Prepare notification details.
    const requestNumber = `REQ-${String(
      task.request_number
    ).padStart(4, "0")}`;

    const preview =
      content.length > 120
        ? `${content.slice(0, 117)}...`
        : content;

    const notifications = [];

    // Notify requester.
    notifications.push({
      recipient_id: task.requester_id,
      actor_id: user.id,
      request_id: id,
      type: "work_note_added",
      title: "New update from your technician",
      message: `${requestNumber}: ${preview}`,
      link: `/requester/requests/${id}`,
    });

    // Retrieve administrator accounts.
    const { data: admins, error: adminsError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("role", "admin");

    if (adminsError) {
      console.error("Administrator lookup error:", adminsError);
    }

    // Notify all administrators.
    for (const admin of admins ?? []) {
      notifications.push({
        recipient_id: admin.id,
        actor_id: user.id,
        request_id: id,
        type: "work_note_added",
        title: "Technician added a work note",
        message: `${requestNumber}: A technician added a work note to "${task.title}".`,
        link: `/dashboard/requests/${id}`,
      });
    }

    // Insert notifications.
    const { error: notificationError } = await supabaseAdmin
      .from("notifications")
      .insert(notifications);

    if (notificationError) {
      console.error(
        "Work note notification error:",
        notificationError
      );
    }

    return NextResponse.json(
      {
        message: "Work note added successfully.",
        comment,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Technician comment API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
