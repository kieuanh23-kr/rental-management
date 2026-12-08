export type ModerationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

export type VisibilityStatus =
  | 'PUBLIC'
  | 'HIDDEN';

export type RestrictionStatus =
  | 'UNRESTRICTED'
  | 'RESTRICTED';

export type RentalStatus =
  | 'AVAILABLE'
  | 'RENTED';

export interface CatalogItem {
  id: string;
  name: string;
}

export interface PostImage {
  id: string;
  imageUrl: string;
  sortOrder?: number;
  isCover?: boolean;
}

export interface PostState {
  moderationStatus: ModerationStatus;
  visibilityStatus: VisibilityStatus;
  restrictionStatus: RestrictionStatus;
  rentalStatus: RentalStatus;
}

export interface PostListItem extends PostState {
  id: string;
  title: string;
  area: string | number;
  rentPrice: string | number;

  rentalTypeId?: string;
  rentalTypeName?: string;
  rentalType?: CatalogItem;

  provinceName?: string;
  province?: CatalogItem;

  wardName?: string;
  ward?: CatalogItem;

  addressDetail?: string;

  coverImage?: PostImage | null;
  coverImageUrl?: string | null;

  createdAt: string;
  updatedAt: string;

  contentVersion?: string;
  restrictionVersion?: string;

  allowedActions?: Record<string, boolean>;
}

export interface PostListQuery {
  keyword?: string;
  rentalTypeId?: string;
  moderationStatus?: ModerationStatus;
  visibilityStatus?: VisibilityStatus;
  restrictionStatus?: RestrictionStatus;
  rentalStatus?: RentalStatus;
  page?: number;
  limit?: number;
}

export interface PostDetail extends PostListItem {
  description: string;

  provinceId?: string;
  wardId?: string;

  deposit?: string | number | null;
  electricityPrice?: string | number | null;
  waterPrice?: string | number | null;
  otherCosts?: string | null;

  contactName?: string | null;
  contactPhone: string;
  zaloPhone?: string | null;

  amenities: CatalogItem[];
  images: PostImage[];

  isDeleted?: boolean;
  isPubliclyVisible?: boolean;
}

export type ModerationAction =
  | 'SUBMIT'
  | 'RESUBMIT'
  | 'APPROVE'
  | 'REJECT'
  | 'RESTRICT';

export type SubmissionType =
  | 'NEW'
  | 'EDITED'
  | 'REJECTED_REVIEW'
  | 'RESTRICTED_REVIEW';

export interface ModerationHistoryItem {
  id: string;

  action: ModerationAction;

  submissionId?: string | null;

  submissionType?: SubmissionType | null;

  submission?: {
    submissionType: SubmissionType;
  } | null;

  previousState: PostState | null;

  newState: PostState;

  reason?: string | null;

  note?: string | null;

  createdAt: string;

  restriction?: {
  id?: string;
  source?: string;
  reportId?: string | null;
  reason?: string | null;
  createdAt?: string;
  resolvedAt?: string | null;
  isActive?: boolean;
} | null;
}

export type EditablePostImage =
  | {
      key: string;
      kind: 'existing';
      image: PostImage;
    }
  | {
      key: string;
      kind: 'new';
      file: File;
    };

export interface EditPostDraft {
  fields: Record<string, string>;
  amenityIds: string[];
  images: EditablePostImage[];
  coverKey: string;
}