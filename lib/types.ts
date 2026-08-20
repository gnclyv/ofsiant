export type Post = {
  id: string;
  caption: string | null;
  image_url: string | null;
  created_at: string;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  is_mine: boolean;
};

export type Comment = {
  id: string;
  content: string;
  created_at: string;
  is_mine: boolean;
};

export type FollowStatus = 'none' | 'pending' | 'accepted' | 'self';

export type UserSummary = {
  id: string;
  name: string;
  is_private: boolean;
  follow_status: FollowStatus;
};

export type Profile = {
  id: string;
  name: string;
  is_private: boolean;
  is_me: boolean;
  follow_status: FollowStatus;
  follower_count: number;
  following_count: number;
  pending_request_count: number; // yalnız öz profilində mənalıdır
};

export type FollowRequest = {
  follower_id: string;
  follower_name: string;
  created_at: string;
};
