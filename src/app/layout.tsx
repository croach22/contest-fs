import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { PostHogProvider } from "@/context/posthog.context";
import { StoreProvider } from "@/context/StoreContext";
import UploadProvider from "@/context/upload.context";
import AuthProvider from "@/context/auth.context";
import { dark } from "@clerk/themes";
import { Toaster } from "@/components/ui/toaster";
import { Analytics } from "@vercel/analytics/react";

import DndProviderComponent from "@/components/DndProvider";
import {
  ENVIRONMENT,
  NEXT_PUBLIC_FACEBOOK_PIXEL_ID,
  NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID,
  NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID,
} from "./api/config/config";

import { Inter } from "next/font/google";
import apiService from "@/services/api.service";
import { auth } from "@clerk/nextjs/server";
import Script from "next/script";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Clik",
  description: "Conversational video editor",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { getToken } = await auth();
  const token = await getToken({ template: "ClikJWT" });
  await apiService.setAuthToken(token);

  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
      }}
      localization={{
        locale: "en-US",
        signUp: {
          start: {
            title: "Create more. Edit less.",
            subtitle:
              "Join the world's top creators using Clik. Sign up today to get your first week free.",
          },
        },
      }}
      dynamic
    >
      <html lang="en">
        <head>
          <meta
            name="google-signin-client_id"
            content={NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID}
          />
          <meta
            name="google-signin-scope"
            content="https://www.googleapis.com/auth/drive.file"
          />
          <Script
            id="fb-pixel"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window,document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${NEXT_PUBLIC_FACEBOOK_PIXEL_ID}');
                fbq('track', 'PageView');
              `,
            }}
          />
          <Script
            id="google-tag-manager"
            strategy="beforeInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID}');
              `,
            }}
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            src="https://www.googletagmanager.com/gtag/js?id=G-8HV0TXZ2XE"
          />
          <Script
            id="google-analytics-config"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', 'G-8HV0TXZ2XE');
              `,
            }}
          />
          <Script
            id="beacon-loader"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                !function(e,t,n){function a(){var e=t.getElementsByTagName("script")[0],n=t.createElement("script");n.type="text/javascript",n.async=!0,n.src="https://beacon-v2.helpscout.net",e.parentNode.insertBefore(n,e)}if(e.Beacon=n=function(t,n,a){e.Beacon.readyQueue.push({method:t,options:n,data:a})},n.readyQueue=[],"complete"===t.readyState)return a();e.attachEvent?e.attachEvent("onload",a):e.addEventListener("load",a,!1)}(window,document,window.Beacon||function(){});
              `,
            }}
          />
          <Script
            id="beacon-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.Beacon('init', '2fd64d84-449b-4219-9125-660313ee7680');
                window.Beacon('config', { display: { style: 'manual' } });
              `,
            }}
          />
          <noscript>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              height="1"
              width="1"
              alt=""
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${NEXT_PUBLIC_FACEBOOK_PIXEL_ID}&ev=PageView&noscript=1`}
            />
          </noscript>
        </head>
        <body className={`${inter.className} antialiased`}>
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
          <PostHogProvider>
            <StoreProvider>
              <AuthProvider initialToken={token ?? undefined}>
                <UploadProvider>
                  <DndProviderComponent>{children}</DndProviderComponent>
                </UploadProvider>
              </AuthProvider>
            </StoreProvider>
            <Toaster />
            {ENVIRONMENT === "PRODUCTION" && <Analytics />}
          </PostHogProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
