"use client";
import Loader from "@/components/loader";
import ClikLogo from "@/components/clicklogo";
import { useUser } from "@clerk/nextjs";
import { useEffect } from "react";
import { observer } from "mobx-react-lite";
import { useStore } from "@/context/StoreContext";
import { useRouter } from "next/navigation";

const Home = observer(() => {
  const { user } = useUser();
  const { UserStore } = useStore();
  const router = useRouter();

  const handleFetchUser = async () => {
    if (!user?.id || !user.firstName) {
      return;
    }
    if (!UserStore.user) {
      await UserStore.fetchUser(
        () => {
          redirectToNextScreen();
        },
        () => {},
      );
    } else if (
      user?.organizationMemberships &&
      user?.organizationMemberships.length > 0
    ) {
      await UserStore.fetchUser(
        () => {
          router.push("/dashboard");
        },
        () => {},
      );
    } else {
      redirectToNextScreen();
    }
  };

  useEffect(() => {
    handleFetchUser();
  }, [user]);

  const redirectToNextScreen = () => {
    if (
      user?.organizationMemberships &&
      user?.organizationMemberships.length > 0
    ) {
      router.push("/dashboard");
    } else {
      router.push("/create-organization");
    }
  };

  return (
    <div className="auth-backGround">
      <div className="flex flex-col items-center justify-center">
        <div className="w-[200px] h-[200px]">
          <ClikLogo />
        </div>
        <div className="mt-0">
          <Loader />
        </div>
      </div>
    </div>
  );
});

export default Home;
