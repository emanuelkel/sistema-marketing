export type UserRole = 'admin' | 'designer' | 'client'

export type RequestStatus =
  | 'draft'
  | 'in_progress'
  | 'in_review'
  | 'changes_requested'
  | 'approved'

export type RevisionStatus = 'pending' | 'approved' | 'changes_requested'

export type PostType = 'reels' | 'stories' | 'feed'

export type Platform = 'instagram' | 'facebook'

export type PostStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'posted'
  | 'failed'

export interface DirectusUser {
  id: string
  first_name: string
  last_name: string
  email: string
  role: string
  avatar?: string
  status: string
  custom_role?: UserRole
}

export interface ArtRequest {
  id: string
  title: string
  description: string
  status: RequestStatus
  client_id: string | DirectusUser
  designer_id?: string | DirectusUser
  deadline?: string
  reference_files?: string[]
  created_at: string
  updated_at: string
}

export interface ArtRevision {
  id: string
  request_id: string | ArtRequest
  file: string
  version: number
  uploaded_by: string | DirectusUser
  feedback?: string
  status: RevisionStatus
  reviewed_by?: string | DirectusUser
  reviewed_at?: string
  created_at: string
}

export interface PostSchedule {
  id: string
  request_id: string | ArtRequest
  revision_id: string | ArtRevision
  scheduled_date: string
  post_type: PostType
  platform: Platform
  caption: string
  hashtags?: string
  status: PostStatus
  approved_by?: string | DirectusUser
  approved_at?: string
  post_id_instagram?: string
  post_id_facebook?: string
  created_by: string | DirectusUser
  created_at: string
}

export interface SocialAccount {
  id: string
  client_id: string | DirectusUser
  platform: Platform
  account_name: string
  page_id?: string
  instagram_account_id?: string
  access_token: string
  token_expires_at?: string
  is_active: boolean
}

export interface Notification {
  id: string
  user_id: string | DirectusUser
  type: string
  title: string
  message: string
  related_collection?: string
  related_id?: string
  read: boolean
  created_at: string
}

export interface AuthUser {
  id: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
  avatar?: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface DirectusSchema {
  art_requests: ArtRequest[]
  art_revisions: ArtRevision[]
  post_schedule: PostSchedule[]
  social_accounts: SocialAccount[]
  notifications: Notification[]
}
