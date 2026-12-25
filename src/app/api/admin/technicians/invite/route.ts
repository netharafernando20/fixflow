
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    // Verify the logged-in user using their server session.
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    // Only administrators may invite technicians.
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    // Validate submitted information.
    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!fullName || fullName.length > 100) {
      return NextResponse.json(
        { error: "Enter a valid full name (maximum 100 characters)." },
        { status: 400 }
      );
    }

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 }
      );
    }

    // Send the Supabase invitation.
    const origin = new URL(request.url).origin;

    const { data, error: invitationError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: `${origin}/auth/confirm?next=/set-password`,
        data: {
          full_name: fullName,
        },
      });

    if (invitationError) {
      return NextResponse.json(
        { error: invitationError.message },
        { status: 400 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        { error: "Supabase did not return an invited user." },
        { status: 500 }
      );
    }

// Ensure the invited user has a technician profile.
const {
  data: technicianProfile,
  error: technicianProfileError,
} =
  await supabaseAdmin
    .from("profiles")
    .upsert(
      {
        id: data.user.id,
        full_name: fullName,
        email,
        role: "technician",
      },
      {
        onConflict: "id",
      }
    )
    .select("id, full_name, email, role")
    .single();

if (
  technicianProfileError ||
  technicianProfile?.role !== "technician"
) {
  console.error("Technician profile setup failed:", {
  message: technicianProfileError?.message,
  code: technicianProfileError?.code,
  details: technicianProfileError?.details,
  hint: technicianProfileError?.hint,
});

  return NextResponse.json(
    {
      error:
        "The invitation was created, but technician profile setup failed. Please check the Supabase profiles table.",
    },
    { status: 500 }
  );
}


    return NextResponse.json(
      {
        message: "Technician invitation sent successfully.",
        technician: {
          id: data.user.id,
          fullName,
          email,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Technician invitation error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while inviting the technician." },
      { status: 500 }
    );
  }
}
