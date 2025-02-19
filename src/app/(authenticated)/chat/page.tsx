import { ChatClient } from "./components/client";
import { auth } from "@clerk/nextjs/server";

export default async function ChatPage() {
  const { getToken } = await auth();

  return <ChatClient initialToken={await getToken()} />;
}
