import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: { projectId: string } },
) {
  try {
    const { projectId } = context.params;
    const { sessionId } = await auth();
    if (!sessionId) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    // Expect body.state to contain the UndoableState
    if (!body || typeof body !== "object" || !body.state) {
      return NextResponse.json(
        { message: "Missing state" },
        { status: 400 },
      );
    }

    const client = await clerkClient();
    const token = await client.sessions.getToken(sessionId, "ClikJWT");

    const upstream = await fetch(
      `${process.env.NEXT_PUBLIC_API_V2_SERVER}/${"projects"}/${projectId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: token.jwt,
        },
        body: JSON.stringify({ remotion_metadata: body.state }),
      },
    );

    if (!upstream.ok) {
      const text = await upstream.text();
      return NextResponse.json({ message: text }, { status: upstream.status });
    }

    const json = await upstream.json();
    return NextResponse.json(json);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Persist remotion metadata error:", e);
    return NextResponse.json(
      { message: e instanceof Error ? e.message : "Unknown error" },
      { status: 500 },
    );
  }
}
