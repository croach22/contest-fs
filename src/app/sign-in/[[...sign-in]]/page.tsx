"use client";
import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="flex items-center justify-center auth-backGround">
      <SignIn
        appearance={{
          elements: {
            socialButtonsBlockButton:
              "bg-white text-gray-900 hover:bg-gray-100 focus:bg-gray-100",
            socialButtonsBlockButton__google:
              "bg-white text-gray-900 hover:bg-gray-100",
            socialButtonsBlockButton__apple:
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
