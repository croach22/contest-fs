import { OrganizationProfile } from "@clerk/nextjs";
export default async function OrganizationProfilePage() {
  return (
    <div className="flex items-center justify-center auth-backGround py-5">
      <OrganizationProfile
        path="/organization-profile"
        appearance={{
          layout: {
            logoImageUrl:
              "https://clik-public-resources.s3.us-east-1.amazonaws.com/clik_logo.png",
          },
        }}
      />
    </div>
  );
}
