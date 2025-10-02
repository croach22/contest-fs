/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth, useOrganizationList, useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import apiService from "@/services/api.service";
import { useRouter } from "next/navigation";

interface IAuthContext {
  loaded: boolean;
  organizationDetails: any;
}

export const AuthContext = createContext<IAuthContext>({} as IAuthContext);

export default function AuthProvider({
  children,
  initialToken,
}: Readonly<{
  children: React.ReactNode;
  initialToken?: string;
}>) {
  const router = useRouter();
  const { session } = useSession();
  const { setActive, isLoaded } = useOrganizationList();
  const [loaded, setLoaded] = useState(false);
  const [organizationDetails, setOrganizationDetails] = useState<any>(null);
  const { isSignedIn, getToken } = useAuth();
  const beforeExpirationRef = React.useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialToken) {
      apiService.setAuthToken(initialToken);
    }
  }, [initialToken]);

  useEffect(() => {
    if (!session?.user && !isLoaded) return;

    // Use the active organization ID from the session by default
    let activeOrgId = session?.lastActiveOrganizationId;

    // If no active organization ID is set, use the first organization from the session
    if (!activeOrgId && setActive) {
      session?.user
        .getOrganizationMemberships()
        .then(({ data: memberships }) => {
          if (memberships.length > 0) {
            activeOrgId = memberships[0].organization.id;
            setActive({ organization: activeOrgId });
            console.log(
              "Setting active organization to first organization:",
              activeOrgId,
            );
            router.refresh();
          }
        });
      return;
    }

    // Store the organization details
    setOrganizationDetails(
      getLastActiveOrganizationDetails(
        session?.user.organizationMemberships,
        activeOrgId,
      ),
    );
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, isLoaded, setActive]);

  useEffect(() => {
    if (isSignedIn) {
      setToken().then((token) => {
        if (!token) return;
        // 12 hours
        beforeExpirationRef.current = setTimeout(setToken, 12 * 60 * 60 * 1000);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn, getToken]);

  const setToken = async () => {
    return getToken({ template: "ClikJWT" }).then((newToken) => {
      if (!newToken) return;
      apiService.setAuthToken(newToken);
      return newToken;
    });
  };

  return (
    <AuthContext.Provider value={{ loaded, organizationDetails }}>
      {children}
    </AuthContext.Provider>
  );
}

// Use app hook
export const useAuthContext = () => {
  return useContext(AuthContext);
};
