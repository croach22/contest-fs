export interface Brief {
  id: string;
  project_id: number;
  video_type: string;
  cut_style: string;
  target_duration: number;
  pacing: number;
  additional_instructions?: string;
  user_prompt?: string;
  submitted: boolean;
  created_time: string;
  modified_time: string;
}
