import React from "react";
import HomePageLayout from "../../components/homepage/page";

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return <HomePageLayout>{children}</HomePageLayout>;
};

export default Layout;