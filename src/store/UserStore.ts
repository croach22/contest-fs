import { getUser } from "@/app/api/services/user";
import { LoginType } from "@/lib/utils";
import { makeAutoObservable } from "mobx";

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  profile_photo_key: string | null;
  registration_token: string | null;
  referral_code: string | null;
  profile_picture_url: string;
  user_organizations: UserOrganization[];
  reffered: boolean;
}

type UserOrganization = {
  organization_id: string | undefined;
};

class UserStore {
  isFrom:LoginType = LoginType.default;  // Initialize as a boolean
  user: User | null = null;
  loading: boolean = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setUser(user: User | null) {
    this.user = user;
  }

  setLoading(loading: boolean) {
    this.loading = loading;
  }

  setError(error: string | null) {
    this.error = error;
  }

  setIsFrom = (isFrom: LoginType) => {
    this.isFrom = isFrom;
  };

   fetchUser = async(
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.setLoading(true);
    this.setError(null);

    await getUser(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (user: any) => {
        this.setUser(user);
        this.setLoading(false);
        onSuccess()
      },
      () => {
        this.setError("Failed to fetch user data");
        this.setLoading(false);
        onError()
      }
    );
  }
}
export default UserStore;