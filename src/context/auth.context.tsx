/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth, useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import apiService from '@/services/api.service';

interface IAuthContext {
  loaded: boolean;
  organizationDetails: any;
}

export const AuthContext = createContext<IAuthContext>(
  {} as IAuthContext
);

export default function AuthProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session } = useSession();
  const [loaded, setLoaded] = useState(false);
  const [organizationDetails, setOrganizationDetails] = useState<any>(null);
  const { isSignedIn, getToken } = useAuth();

  useEffect(() => {
    if (session) {
      setOrganizationDetails(getLastActiveOrganizationDetails(
        session?.user.organizationMemberships,
        session?.lastActiveOrganizationId,
      ));
      setLoaded(true);
    }
  }, [session]);

  useEffect(() => {
    if (isSignedIn) {
      getToken().then((token) => {
        apiService.setAuthToken(token);
      });
    }
  }, [isSignedIn, getToken]);

  return (
    <AuthContext.Provider value={{ loaded, organizationDetails }}>
    <>
      {children}
    </>
    </AuthContext.Provider>
  );
}

// Use app hook
export const useAuthContext = () => {
  return useContext(AuthContext);
};
