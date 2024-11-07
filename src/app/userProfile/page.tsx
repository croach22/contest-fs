import { UserProfile } from '@clerk/nextjs'

const UserProfilePage = () => <div className='flex justify-center auth-backGround'><UserProfile path="/userProfile"/></div>

export default UserProfilePage