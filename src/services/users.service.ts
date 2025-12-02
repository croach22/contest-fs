import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { User } from "@/types/user";

class UsersService {
  async getUser() {
    const res = await apiService.get<User>(ENDPOINTS.USER);
    return res.data;
  }

  async updateUser(userData: Partial<User>) {
    const res = await apiService.patch<User>(ENDPOINTS.USER, userData);
    return res.data;
  }
}

const usersService = new UsersService();
export default usersService;
