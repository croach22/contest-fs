import { OrganizationProfile } from "@clerk/nextjs";

export default function OrganizationProfilePage() {
  return (
    <div className="flex items-center justify-center auth-backGround">
      <OrganizationProfile path="/organization-profile" />
    </div>
  );
}
