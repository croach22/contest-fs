"use client";
import { SignUp } from "@clerk/nextjs";
import { useStore } from "@/context/StoreContext";
import { useEffect } from "react";
import { LoginType } from "@/lib/utils";

export default function Page() {
  const { UserStore } = useStore();

  useEffect(() => {
    UserStore.setIsFrom(LoginType.signUp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex items-center justify-center auth-backGround">
      <SignUp
        appearance={{
          layout: {
            logoImageUrl:
              "https://clik-public-resources.s3.us-east-1.amazonaws.com/clik_logo.png",
          },
          elements: {
            headerTitle: "Create more. Edit less.",
            headerSubtitle: "Join the world’s top creators using Clik. Sign up today to get your first two months free."
          }
        }}
      />
    </div>
  );
}
