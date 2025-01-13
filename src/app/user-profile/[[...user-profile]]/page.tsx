"use client";
import { UserProfile } from "@clerk/nextjs";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useRouter } from "next/navigation";

const UserProfilePage = () => {
  const router = useRouter();
  return (
    <div className="flex items-center justify-center auth-backGround p-10">
      <div className="flex flex-col">
        <button
          className="flex items-center space-x-1 content-start text-white text-sm pb-4"
          onClick={() => router.push("/dashboard")}
        >
          <Icon
            icon="ic:round-chevron-left"
            className="text-2xl cursor-pointer"
          />
          <span>Back to dashboard</span>
        </button>
        <UserProfile
          path="/user-profile"
          appearance={{
            layout: {
              logoImageUrl:
                "https://clik-public-resources.s3.us-east-1.amazonaws.com/clik_logo.png",
            },
          }}
        />
      </div>
    </div>
  );
};

export default UserProfilePage;
