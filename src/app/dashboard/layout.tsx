"use client"
import React, { useEffect } from "react";
import HomePageLayout from "@/components/homepage";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useStore } from "@/context/StoreContext";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { UserStore } = useStore();

  useEffect(() => {
    if (!UserStore.user) {
      UserStore.fetchUser();
    }
  }, [UserStore]);

  useEffect(() => {
    const fetchAlbums = async () => {
      await albumsFolderStore.fetchAlbums(
        UserStore.user?.user_organizations[0]?.organization_id
      );
    };
    fetchAlbums();
  }, [UserStore.user?.user_organizations[0]?.organization_id]);
  return <HomePageLayout>{children}</HomePageLayout>;
};

export default Layout;