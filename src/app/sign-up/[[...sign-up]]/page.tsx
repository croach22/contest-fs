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
