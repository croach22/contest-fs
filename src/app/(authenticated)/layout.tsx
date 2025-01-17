"use client";
import React from "react";
import HomePageLayout from "@/components/homepage";
import { useAuth } from '@clerk/nextjs';
import apiService from '@/services/api.service';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isSignedIn, getToken } = useAuth();
  if (isSignedIn) {
    getToken().then((token) => {
      apiService.setAuthToken(token);
    });
  }
  return <HomePageLayout>
    {children}
  </HomePageLayout>;
};

export default Layout;
