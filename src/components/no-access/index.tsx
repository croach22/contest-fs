import { SignOutButton } from "@clerk/nextjs";
import { Button } from "../ui/button";

export default function NoAccess({
  text = "You do not have access to this folder",
}: Readonly<{ text?: string }>) {
  return (
    <div className="flex flex-col gap-2 justify-center items-center h-full text-white bg-neutral-900">
      {text}
      <SignOutButton>
        <Button
          className="bg-white text-black rounded-md py-2 hover:bg-white"
          variant="ghost"
        >
          Logout
        </Button>
      </SignOutButton>
    </div>
  );
}
