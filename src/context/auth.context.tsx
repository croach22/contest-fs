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
  const beforeExpirationRef = React.useRef<NodeJS.Timeout | null>(null);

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
      setToken().then((token) => {
        if (!token) return;
        const decodedToken = JSON.parse(atob(token.split('.')[1]));
        const now = new Date().getTime();
        const beforeExpiration = decodedToken.exp * 1000 - now;
        const beforeNbf = decodedToken.nbf * 1000 - now;
        const refreshTime = beforeExpiration - beforeNbf;
        console.log('refreshing token in', refreshTime);
        
        beforeExpirationRef.current = setTimeout(setToken, refreshTime);
      });
    }
  }, [isSignedIn, getToken]);

  const setToken = async () => {
    return getToken().then((newToken) => {
      if (!newToken) return;
      apiService.setAuthToken(newToken);
      return newToken;
    });
  }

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
