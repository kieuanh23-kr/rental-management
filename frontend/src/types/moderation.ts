import type {
  PostListItem,
  PostListQuery,
  PostDetail,
  PostState,
  SubmissionType,
  ModerationHistoryItem,
} from './post';

export type DeletedScope =
  | 'NOT_DELETED'
  | 'DELETED'
  | 'ALL';

export interface PostOwner {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  status: 'ACTIVE' | 'LOCKED';
}

export interface ModerationSubmission {
  id: string;
  submissionType: SubmissionType;
  submittedContentVersion: string;
  submittedAt: string;
  reviewedAt?: string | null;
}

export interface AdminPostListItem extends PostListItem {
  owner: PostOwner;

  isDeleted: boolean;
  deletedAt: string | null;

  contentVersion: string;
  restrictionVersion: string;

  currentSubmission: ModerationSubmission | null;
}

export interface ModerationListBaseQuery
  extends Omit<PostListQuery, 'moderationStatus'> {
  provinceId?: string;
  wardId?: string;
}

export interface AdminPostQuery
  extends ModerationListBaseQuery {
  moderationStatus?: PostListQuery['moderationStatus'];
  deletedScope?: DeletedScope;
  createdFrom?: string;
  createdTo?: string;
}

export interface PendingPostQuery
  extends ModerationListBaseQuery {
  submissionType?: SubmissionType;
  submittedFrom?: string;
  submittedTo?: string;
}

export interface ModerationActor {
  id: string;
  role?: 'ADMIN' | 'USER';
  username: string | null;
  fullName: string | null;
}

export interface AdminModerationHistoryItem
  extends ModerationHistoryItem {
  postId: string;
  actor: ModerationActor;
  submission: ModerationSubmission | null;
}

export interface PostRestriction {
  id: string;
  historyId: string;
  reportId: string | null;
  source: string;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
}

export type AdminPostDetail =
  PostDetail &
  AdminPostListItem & {
    latestSubmission: ModerationSubmission | null;

    latestModerationResult:
      | (ModerationHistoryItem & {
          actor: ModerationActor;
        })
      | null;

    restrictions: PostRestriction[];
    activeRestrictions: PostRestriction[];

    allowedActions: {
      canApprove: boolean;
      canReject: boolean;
      canRestrict: boolean;
    };
  };

// Kiểm soát phiên bản bài đăng

export interface ModerationVersion {
  contentVersion: string;
  restrictionVersion: string;
}

export interface ReviewVersion
  extends ModerationVersion {
  submissionId: string;
}

export interface ApprovePostPayload
  extends ReviewVersion {
  note?: string;
}

export interface RejectPostPayload
  extends ReviewVersion {
  reason: string;
}

export interface RestrictPostPayload
  extends ModerationVersion {
  reason: string;
}

// Kết quả kiểm duyệt

export interface ReviewResult extends PostState {
  id: string;
  isDeleted: boolean;

  contentVersion: string;
  restrictionVersion: string;

  submissionId: string | null;
  historyId: string;
  restrictionId?: string;

  reviewedAt?: string;
  restrictedAt?: string;

  currentSubmission: null;
}

// Kiểm duyệt hàng loạt

export interface BulkReviewItem extends ReviewVersion {
  postId: string;
}

export type BulkReviewPayload =
  | {
      action: 'APPROVE';
      items: BulkReviewItem[];
      note?: string;
    }
  | {
      action: 'REJECT';
      items: BulkReviewItem[];
      reason: string;
    };

export interface BulkReviewItemResult {
  postId: string;
  success: boolean;
  processed: boolean;
  statusCode: number;
  message: string;
  data: ReviewResult | null;
}

export interface BulkReviewResult {
  action: 'APPROVE' | 'REJECT';
  total: number;
  successCount: number;
  failedCount: number;
  notProcessedCount: number;
  results: BulkReviewItemResult[];
}