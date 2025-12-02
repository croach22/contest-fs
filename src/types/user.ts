export interface User {
  id: number;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  profile_photo_key?: string;
  user_type_id: number;
  created_time: string;
  modified_time?: string;
  profile_face_id?: string;
  sub?: string;
  user_pool?: string;
  external_id?: string;
  external_profile_picture_link?: string;
  referral_code?: string;
  registration_token?: string;
  profile_picture_url?: string;
  self_description?: string;
  creator_vertical?: string;
  referral_source?: string;
}
