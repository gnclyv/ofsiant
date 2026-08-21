export type FollowStatus = 'none' | 'pending' | 'accepted' | 'self';

export type Post = {
  id: string;
  caption: string | null;
  image_url: string | null;
  created_at: string;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  is_mine: boolean;
  author_id: string;
  author_username: string;
  author_avatar_url: string | null;
  author_is_verified: boolean;
  author_follow_status: FollowStatus;
};

export type Comment = {
  id: string;
  content: string;
  created_at: string;
  is_mine: boolean;
  author_id: string;
  author_username: string;
  author_avatar_url: string | null;
  author_is_verified: boolean;
};

export type UserSummary = {
  id: string;
  username: string;
  avatar_url: string | null;
  is_verified: boolean;
  is_private: boolean;
  follow_status: FollowStatus;
};

export type Profile = {
  id: string;
  username: string;
  avatar_url: string | null;
  is_private: boolean;
  is_verified: boolean;
  is_admin: boolean;
  is_me: boolean;
  follow_status: FollowStatus;
  follower_count: number;
  following_count: number;
  pending_request_count: number; // yalnız öz profilində mənalıdır
};

export type FollowRequest = {
  follower_id: string;
  follower_username: string;
  follower_avatar_url: string | null;
  created_at: string;
};
