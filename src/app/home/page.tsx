"use client";
import Loader from "@/components/loader";
import ClikLogo from "@/components/clicklogo";
import { useAuth, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { useStore } from "@/context/StoreContext";
import { createUser } from "../api/services/user";
import { LoginType } from "@/lib/utils";
import { useRouter } from 'next/navigation'

const Home = observer(() => {
  const { user } = useUser();
  const { getToken } = useAuth();
  const { UserStore } = useStore();
  const [authToken, setAuthToken] = useState<string | null>(null);
  const router = useRouter()

  // Fetch and set the access token
  const fetchAccessToken = async () => {
    try {
      const template = "ClikJWT";
      const accessToken = await getToken({ template });
      if (accessToken) {
        localStorage.setItem("authToken", accessToken);
        setAuthToken(accessToken);
      }
    } catch (error) {
      console.error("Error fetching access token:", error);
    }
  };

  // Create user handler
  const handleCreateUser = async () => {

    if (!user?.id || !user.firstName || !authToken) {
      console.warn("User data or token is missing. Retrying token fetch...");
      await fetchAccessToken();
      return;
    }

    if (UserStore.isFrom === LoginType.signUp) {
      const userdata = {
        first_name: user.firstName,
        last_name: user.lastName,
        email: user.emailAddresses[0]?.emailAddress || "",
        phone_number: user.phoneNumbers[0]?.phoneNumber || "",
        external_id: user.id,
      };

      createUser(
        userdata,
        async () => {
          await UserStore.setIsFrom(LoginType.default);
          await UserStore.fetchUser(
            () => {
              redirectToNextScreen();
            },
            () => { },
          );
          console.log(UserStore.user, "User created successfully.");
        },
        () => {
          UserStore.setIsFrom(LoginType.default);
        },
      );
    } else {
      if (!UserStore.user) {
        await UserStore.fetchUser(
          () => {
            redirectToNextScreen();
          },
          () => { },
        );
      } else if (UserStore.isFrom === LoginType.default &&
        user?.organizationMemberships &&
        user?.organizationMemberships.length > 0
      ) {
        await UserStore.fetchUser(
          () => {
            router.push("/dashboard");
          },
          () => { },
        );
      }
    }
  };

  // Fetch token on component mount
  useEffect(() => {
    fetchAccessToken();
  }, []);

  // Attempt user creation when user changes
  useEffect(() => {
    handleCreateUser();
  }, [user, authToken]);

  const redirectToNextScreen = () => {
    console.log("user",user?.organizationMemberships &&
      user?.organizationMemberships.length > 0 , user);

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
