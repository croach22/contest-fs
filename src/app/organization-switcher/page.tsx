import { OrganizationSwitcher } from '@clerk/nextjs'

export default function OrganizationSwitcherPage() {
  return (
    <div className="flex items-center justify-center auth-backGround py-5">
      <OrganizationSwitcher/>
    </div>
  )
}