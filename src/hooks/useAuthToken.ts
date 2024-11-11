// hooks/useAuthToken.ts
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";

const useAuthToken = () => {
  const { getToken } = useAuth(); 
  const [accessToken, setAccessToken] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchToken = async () => {
      if (typeof window === "undefined") return;
      const token = await getToken();
      setAccessToken(token);
    };
    fetchToken();
  }, [getToken]);

  return accessToken;
};

export default useAuthToken;
