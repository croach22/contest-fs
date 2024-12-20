"use client";
import { useStore } from "@/context/StoreContext";
import { LoginType } from "@/lib/utils";
import { SignIn } from "@clerk/nextjs";
import { useEffect } from "react";

export default function Page() {
  const { UserStore } = useStore();
  useEffect(() => {
    UserStore.setIsFrom(LoginType.signIn);
  }, []);
  return (
    <div className="flex items-center justify-center auth-backGround">
      <SignIn
        appearance={{
          layout: {
            // will implement here when backend provide url
            logoImageUrl: "",
          },
        }}
      />
    </div>
  );
}
