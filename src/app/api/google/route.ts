import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function GET(req: Request): Promise<Response> {
  const { userId } = await auth();
  console.log("🚀 ~ GET ~ userId:", userId);

  if (!userId) {
    return NextResponse.json({ message: "User not found" });
  }

  // Get the OAuth access token for the user
  const provider = "oauth_google"; // Update the provider to match your Google OAuth setup

  const client = await clerkClient();

  const clerkResponse = await client.users.getUserOauthAccessToken(
    userId,
    provider,
  );
  console.log("🚀 ~ GET ~ clerkResponse:", clerkResponse);

  const accessToken: string = clerkResponse[0]?.token || "";

  if (!accessToken) {
    return NextResponse.json(
      { message: "Access token not found" },
      { status: 401 },
    );
  }

  // Extract the file ID from the request (assuming it's a query parameter)
  const url = new URL(req.url);
  const fileId: string | null = url.searchParams.get("fileId");

  if (!fileId) {
    return NextResponse.json(
      { message: "File ID is required" },
      { status: 400 },
    );
  }

  // Construct the Google Drive API URL
  const googleDriveUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

  try {
    // Fetch the file content from Google Drive
    const googleResponse = await fetch(googleDriveUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!googleResponse.ok) {
      return NextResponse.json(
        { message: "Failed to fetch file from Google Drive" },
        { status: googleResponse.status },
      );
    }

    // Parse and return the file content
    const fileContent = await googleResponse.text(); // Assuming the file is text. Adjust as needed for binary data.

    return NextResponse.json({ message: fileContent });
  } catch (error) {
    return NextResponse.json(
      { message: "Error fetching file", error: (error as Error).message },
      { status: 500 },
    );
  }
}
