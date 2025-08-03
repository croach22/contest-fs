/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth, useOrganizationList, useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import apiService from "@/services/api.service";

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
    const pickOrg = async () => {
      if (!session?.user || !isLoaded) return;

      // Already active? just use it.
      let activeOrgId = session.lastActiveOrganizationId;

      // None active → pick the first membership and set it.
      if (!activeOrgId && session.user.organizationMemberships?.length) {
        activeOrgId = session.user.organizationMemberships[0].organization.id;
        try {
          await setActive({ organization: activeOrgId });
        } catch (err) {
          console.error("Unable to set active org", err);
        }
      }

      /* Store details for the rest of the app */
      setOrganizationDetails(
        getLastActiveOrganizationDetails(
          session.user.organizationMemberships,
          activeOrgId,
        ),
      );
      setLoaded(true);
    };

    pickOrg();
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
