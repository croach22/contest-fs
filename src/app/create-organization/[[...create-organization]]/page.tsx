import { CreateOrganization } from "@clerk/nextjs";

export default function CreateOrganizationPage() {
  return (
    <div className="flex items-center justify-center auth-backGround">
      <CreateOrganization path="/create-organization" hideSlug={true} />
    </div>
  );
}
