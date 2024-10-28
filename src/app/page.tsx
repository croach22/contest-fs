"use client";
import { SignOutButton, useOrganization, useSession, useUser } from '@clerk/nextjs'

export default function Home() {
  const { user } = useUser();
  const { session } = useSession();
  const { organization } = useOrganization();

  console.log(user,"userData")  // its returns userdata
  console.log(session,"session") // session data
  console.log(organization,"organization") // organization

  return (
    <div className="grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20 font-[family-name:var(--font-geist-sans)]">
     Clik-web
     <SignOutButton>
      <button>SignOut</button>
    </SignOutButton>
    </div>
  );
}
