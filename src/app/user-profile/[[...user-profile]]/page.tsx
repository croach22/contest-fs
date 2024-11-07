import { UserProfile } from '@clerk/nextjs'

const UserProfilePage = () => <div className='flex justify-center auth-backGround'><UserProfile path="/user-profile"/></div>

export default UserProfilePage