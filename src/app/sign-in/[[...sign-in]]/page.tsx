"use client";
import { useStore } from "@/context/StoreContext";
import { LoginType } from "@/lib/utils";
import { SignIn } from "@clerk/nextjs";
import { useEffect } from "react";

export default function Page() {
  const { UserStore } = useStore();
  useEffect(() => {
    UserStore.setIsFrom(LoginType.signIn);
  }, [UserStore]);
  return (
    <div className="flex items-center justify-center auth-backGround">
      <SignIn
        appearance={{
          elements: {
            socialButtonsBlockButton:
              "bg-white text-gray-900 hover:bg-gray-100 focus:bg-gray-100",
            socialButtonsBlockButton__google:
              "bg-white text-gray-900 hover:bg-gray-100",
          },
          layout: {
            logoImageUrl:
              "https://clik-public-resources.s3.us-east-1.amazonaws.com/clik_logo.png",
          },
        }}
      />
    </div>
  );
}
