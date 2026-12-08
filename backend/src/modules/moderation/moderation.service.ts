import {
  Injectable,
  ForbiddenException,
  BadRequestException,
   NotFoundException,
   ConflictException,
   HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
  SelectQueryBuilder,
  Brackets,
  In,
  IsNull,
} from 'typeorm';

import {
    Account,
  Post,
  PostImage,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
  PostAmenity
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationStatus,
  ModerationAction,
  RestrictionStatus,
  RestrictionSource,
} from '../../common/enums';

import {
  AdminPostQueryDto,
  PendingPostQueryDto,
  ModerationListBaseDto,
  DeletedScope,
  ApprovePostDto,
  RejectPostDto,
  RestrictPostDto,
  BulkReviewDto,
} from './dto';

import {
    snapshotPostState,
    canApprovePost,
  canRejectPost,
  canDirectlyRestrictPost,
} from '../../common/utils/post-state.util';

import { PostHistoryQueryDto } from '../post/dto';

type AdminPostListEntity = Post & {
  coverImage?: PostImage | null;
  currentSubmission?: ModerationSubmission | null;
};

@Injectable()
export class ModerationService {
  constructor(
    private readonly dataSource: DataSource,
  ) {}

  private async validateAdmin(
    manager: EntityManager,
    adminId: string,
  ): Promise<void> {
    const account = await manager
      .getRepository(Account)
      .findOneBy({
        id: adminId,
      });

    if (
      !account ||
      account.role !== AccountRole.ADMIN ||
      account.status !== AccountStatus.ACTIVE
    ) {
      throw new ForbiddenException(
        'Bạn không có quyền thực hiện chức năng kiểm duyệt bài đăng.',
      );
    }
  }

  private buildPostListQuery(
    manager?: EntityManager,
    ): SelectQueryBuilder<Post> {
    const repository = manager
        ? manager.getRepository(Post)
        : this.dataSource.getRepository(Post);

    return repository
        .createQueryBuilder('post')
        .innerJoinAndSelect(
        'post.owner',
        'owner',
        )
        .innerJoinAndSelect(
        'post.rentalType',
        'rentalType',
        )
        .innerJoinAndSelect(
        'post.ward',
        'ward',
        )
        .innerJoinAndSelect(
        'ward.province',
        'province',
        )
        .leftJoinAndMapOne(
        'post.coverImage',
        PostImage,
        'coverImage',
        'coverImage.postId = post.id AND coverImage.isCover = TRUE',
        )
        .leftJoinAndMapOne(
        'post.currentSubmission',
        ModerationSubmission,
        'submission',
        'submission.postId = post.id AND submission.reviewedAt IS NULL',
        );
    }

    private applyCommonFilters(
        qb: SelectQueryBuilder<Post>,
        query: ModerationListBaseDto,
        ): void {
        if (query.keyword) {
            const keyword = query.keyword.trim();

            // Escape ký tự đặc biệt trong LIKE/ILIKE
            const escapedKeyword = keyword.replace(
            /[\\%_]/g,
            '\\$&',
            );

            const searchPattern =
            `%${escapedKeyword}%`;

            qb.andWhere(
            new Brackets((where) => {
                where
                .where(
                    'CAST(post.id AS TEXT) = :exactKeyword',
                    { exactKeyword: keyword },
                )
                .orWhere(
                    'post.title ILIKE :searchPattern',
                    { searchPattern },
                )
                .orWhere(
                    'owner.fullName ILIKE :searchPattern',
                )
                .orWhere(
                    'owner.email ILIKE :searchPattern',
                )
                .orWhere(
                    'owner.phone ILIKE :searchPattern',
                );
            }),
            );
        }

        if (query.rentalTypeId) {
            qb.andWhere(
            'post.rentalTypeId = :rentalTypeId',
            {
                rentalTypeId: query.rentalTypeId,
            },
            );
        }

        if (query.provinceId) {
            qb.andWhere(
            'province.id = :provinceId',
            {
                provinceId: query.provinceId,
            },
            );
        }

        if (query.wardId) {
            qb.andWhere(
            'post.wardId = :wardId',
            {
                wardId: query.wardId,
            },
            );
        }

        if (query.visibilityStatus) {
            qb.andWhere(
            'post.visibilityStatus = :visibilityStatus',
            {
                visibilityStatus:
                query.visibilityStatus,
            },
            );
        }

        if (query.restrictionStatus) {
            qb.andWhere(
            'post.restrictionStatus = :restrictionStatus',
            {
                restrictionStatus:
                query.restrictionStatus,
            },
            );
        }

        if (query.rentalStatus) {
            qb.andWhere(
            'post.rentalStatus = :rentalStatus',
            {
                rentalStatus: query.rentalStatus,
            },
            );
        }
        }
    
    private applyDateRange(
        qb: SelectQueryBuilder<Post>,
        column:
            | 'post.createdAt'
            | 'submission.submittedAt',
        from?: string,
        to?: string,
        ): void {
        if (from && to && from > to) {
            throw new BadRequestException(
            'Ngày bắt đầu không được lớn hơn ngày kết thúc.',
            );
        }

        if (from) {
            const fromDate = new Date(
            `${from}T00:00:00+07:00`,
            );

            qb.andWhere(
            `${column} >= :fromDate`,
            { fromDate },
            );
        }

        if (to) {
            const toDate = new Date(
            `${to}T00:00:00+07:00`,
            );

            // Lấy đầu ngày kế tiếp
            toDate.setTime(
            toDate.getTime() + 24 * 60 * 60 * 1000,
            );

            qb.andWhere(
            `${column} < :toDate`,
            { toDate },
            );
        }
        }

    private mapAdminPostListItem(
        post: AdminPostListEntity,
        ) {
        return {
            id: post.id,
            title: post.title,
            area: post.area,
            rentPrice: post.rentPrice,

            rentalType: {
            id: post.rentalType.id,
            name: post.rentalType.name,
            },

            province: {
            id: post.ward.province.id,
            name: post.ward.province.name,
            },

            ward: {
            id: post.ward.id,
            name: post.ward.name,
            },

            addressDetail: post.addressDetail,

            owner: {
            id: post.owner.id,
            fullName: post.owner.fullName,
            email: post.owner.email,
            phone: post.owner.phone,
            status: post.owner.status,
            },

            coverImage: post.coverImage
            ? {
                id: post.coverImage.id,
                imageUrl:
                    `/api/images/${post.coverImage.id}`,
                isCover: post.coverImage.isCover,
                }
            : null,

            ...snapshotPostState(post),

            contentVersion: post.contentVersion,
            restrictionVersion:
            post.restrictionVersion,

            currentSubmission: post.currentSubmission
            ? {
                id: post.currentSubmission.id,

                submissionType:
                    post.currentSubmission.submissionType,

                submittedContentVersion:
                    post.currentSubmission
                    .submittedContentVersion,

                submittedAt:
                    post.currentSubmission.submittedAt,
                }
            : null,

            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
            deletedAt: post.deletedAt,
        };
        }

    private async executePostListQuery(
        qb: SelectQueryBuilder<Post>,
        query: ModerationListBaseDto,
        ) {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;

        const [posts, total] = await qb
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            items: posts.map((post) =>
            this.mapAdminPostListItem(
                post as AdminPostListEntity,
            ),
            ),

            pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            },
        };
        }

    async getAdminPosts(
    adminId: string,
    query: AdminPostQueryDto,
    ) {
    await this.validateAdmin(
        this.dataSource.manager,
        adminId,
    );

    const qb = this.buildPostListQuery();

    // 1. Bộ lọc dùng chung
    this.applyCommonFilters(qb, query);

    // 2. Phạm vi xóa mềm
    const deletedScope =
        query.deletedScope ??
        DeletedScope.NOT_DELETED;

    if (
        deletedScope === DeletedScope.NOT_DELETED
    ) {
        qb.andWhere(
        'post.isDeleted = FALSE',
        );
    } else if (
        deletedScope === DeletedScope.DELETED
    ) {
        qb.andWhere(
        'post.isDeleted = TRUE',
        );
    }

    // Với ALL: không áp dụng điều kiện isDeleted

    // 3. Trạng thái kiểm duyệt
    if (query.moderationStatus) {
        qb.andWhere(
        'post.moderationStatus = :moderationStatus',
        {
            moderationStatus:
            query.moderationStatus,
        },
        );
    }

    // 4. Khoảng ngày tạo
    this.applyDateRange(
        qb,
        'post.createdAt',
        query.createdFrom,
        query.createdTo,
    );

    // 5. Sắp xếp
    qb.orderBy(
        'post.createdAt',
        'DESC',
    ).addOrderBy(
        'post.id',
        'DESC',
    );

    // 6. Phân trang
    return this.executePostListQuery(
        qb,
        query,
    );
    }

    async getPendingPosts(
        adminId: string,
        query: PendingPostQueryDto,
        ) {
        await this.validateAdmin(
            this.dataSource.manager,
            adminId,
        );

        const qb = this.buildPostListQuery();

        // 1. Các điều kiện cố định
        qb.andWhere(
            'post.moderationStatus = :pendingStatus',
            {
            pendingStatus:
                ModerationStatus.PENDING,
            },
        );

        qb.andWhere(
            'post.isDeleted = FALSE',
        );

        qb.andWhere(
            'submission.id IS NOT NULL',
        );

        // 2. Bộ lọc dùng chung
        this.applyCommonFilters(
            qb,
            query,
        );

        // 3. Loại kiểm duyệt
        if (query.submissionType) {
            qb.andWhere(
            'submission.submissionType = :submissionType',
            {
                submissionType:
                query.submissionType,
            },
            );
        }

        // 4. Khoảng ngày gửi kiểm duyệt
        this.applyDateRange(
            qb,
            'submission.submittedAt',
            query.submittedFrom,
            query.submittedTo,
        );

        // 5. Ưu tiên bài gửi duyệt lâu nhất
        qb.orderBy(
            'submission.submittedAt',
            'ASC',
        ).addOrderBy(
            'post.id',
            'ASC',
        );

        // 6. Phân trang
        return this.executePostListQuery(
            qb,
            query,
        );
            }

    async getAdminPostDetail(
    adminId: string,
    postId: string,
    ) {
    return this.dataSource.transaction(
        'REPEATABLE READ',
        async (manager) => {
        await this.validateAdmin(
            manager,
            adminId,
        );

        // 1. Lấy thông tin bài đăng
        const post = await this.buildPostListQuery(
            manager,
        )
            .andWhere(
            'post.id = :postId',
            { postId },
            )
            .getOne() as AdminPostListEntity | null;

        if (!post) {
            throw new NotFoundException(
            'Không tìm thấy bài đăng.',
            );
        }

        // 2. Lấy danh sách hình ảnh
        const images = await manager
            .getRepository(PostImage)
            .find({
            where: {
                postId,
            },
            order: {
                displayOrder: 'ASC',
            },
            });

        // 3. Lấy danh sách tiện nghi
        const postAmenities = await manager
            .getRepository(PostAmenity)
            .find({
            where: {
                postId,
            },
            relations: {
                amenity: true,
            },
            order: {
                amenityId: 'ASC',
            },
            });

        // 4. Lấy lần gửi kiểm duyệt gần nhất
        const latestSubmission = await manager
            .getRepository(ModerationSubmission)
            .findOne({
            where: {
                postId,
            },
            order: {
                submittedAt: 'DESC',
                id: 'DESC',
            },
            });

        // 5. Lấy kết quả kiểm duyệt gần nhất
        const latestModerationResult = await manager
            .getRepository(ModerationHistory)
            .findOne({
            where: {
                postId,
                action: In([
                ModerationAction.APPROVE,
                ModerationAction.REJECT,
                ModerationAction.RESTRICT,
                ]),
            },
            relations: {
                actor: true,
            },
            order: {
                createdAt: 'DESC',
                id: 'DESC',
            },
            });

        // 6. Lấy các lý do hạn chế
        const restrictions = await manager
            .getRepository(PostRestriction)
            .find({
            where: {
                postId,
            },
            order: {
                createdAt: 'DESC',
                id: 'DESC',
            },
            });

        const restrictionItems = restrictions.map(
            (restriction) => ({
            id: restriction.id,
            historyId: restriction.historyId,
            reportId: restriction.reportId,
            source: restriction.source,
            reason: restriction.reason,
            createdAt: restriction.createdAt,
            resolvedAt: restriction.resolvedAt,
            }),
        );

        // 7. Kiểm tra phiếu chờ kiểm duyệt
        const hasCurrentSubmission =
            Boolean(post.currentSubmission);

        // 8. Trả về thông tin chi tiết
        return {
            ...this.mapAdminPostListItem(post),

            description: post.description,

            deposit: post.deposit,
            electricityPrice: post.electricityPrice,
            waterPrice: post.waterPrice,
            otherCosts: post.otherCosts,

            contactName: post.contactName,
            contactPhone: post.contactPhone,
            zaloPhone: post.zaloPhone,

            images: images.map((image) => ({
            id: image.id,
            imageUrl: `/api/images/${image.id}`,
            isCover: image.isCover,
            displayOrder: image.displayOrder,
            })),

            amenities: postAmenities.map(
            (postAmenity) => ({
                id: postAmenity.amenity.id,
                name: postAmenity.amenity.name,
            }),
            ),

            latestSubmission: latestSubmission
            ? {
                id: latestSubmission.id,
                submissionType:
                    latestSubmission.submissionType,
                submittedContentVersion:
                    latestSubmission.submittedContentVersion,
                submittedAt:
                    latestSubmission.submittedAt,
                reviewedAt:
                    latestSubmission.reviewedAt,
                }
            : null,

            latestModerationResult:
            latestModerationResult
                ? {
                    id: latestModerationResult.id,
                    submissionId:
                    latestModerationResult.submissionId,
                    action:
                    latestModerationResult.action,

                    actor: {
                    id: latestModerationResult.actorId,
                    username:
                        latestModerationResult.actor.username,
                    fullName:
                        latestModerationResult.actor.fullName,
                    },

                    previousState:
                    latestModerationResult.previousState,
                    newState:
                    latestModerationResult.newState,

                    reason:
                    latestModerationResult.reason,
                    note:
                    latestModerationResult.note,
                    createdAt:
                    latestModerationResult.createdAt,
                }
                : null,

            restrictions: restrictionItems,

            activeRestrictions:
            restrictionItems.filter(
                (restriction) =>
                restriction.resolvedAt === null,
            ),

            allowedActions: {
            canApprove:
                hasCurrentSubmission &&
                canApprovePost(post),

            canReject:
                hasCurrentSubmission &&
                canRejectPost(post),

            canRestrict:
                canDirectlyRestrictPost(post),
            },
        };
        },
    );
    }

    async getAdminPostModerationHistory(
        adminId: string,
        postId: string,
        query: PostHistoryQueryDto,
        ) {
        return this.dataSource.transaction(
            'REPEATABLE READ',
            async (manager) => {
            // 1. Kiểm tra quyền Admin
            await this.validateAdmin(
                manager,
                adminId,
            );

            // 2. Kiểm tra bài đăng tồn tại
            const post = await manager
                .getRepository(Post)
                .findOne({
                where: {
                    id: postId,
                },
                withDeleted: true,
                select: {
                    id: true,
                },
                });

            if (!post) {
                throw new NotFoundException(
                'Không tìm thấy bài đăng.',
                );
            }

            // 3. Xác định thông tin phân trang
            const page = query.page ?? 1;
            const limit = query.limit ?? 10;

            const skip = (page - 1) * limit;

            // 4. Lấy lịch sử kiểm duyệt
            const [histories, total] =
                await manager
                .getRepository(ModerationHistory)
                .findAndCount({
                    where: {
                    postId,
                    },

                    relations: {
                    actor: true,
                    submission: true,
                    },

                    order: {
                    createdAt: 'DESC',
                    id: 'DESC',
                    },

                    skip,
                    take: limit,
                });

            // 5. Lấy thông tin hạn chế của
            // các bản ghi lịch sử trên trang hiện tại
            const historyIds = histories.map(
                (history) => history.id,
            );

            const restrictions =
                historyIds.length > 0
                ? await manager
                    .getRepository(PostRestriction)
                    .find({
                        where: {
                        postId,
                        historyId: In(historyIds),
                        },
                    })
                : [];

            const restrictionMap = new Map(
                restrictions.map(
                (restriction) => [
                    restriction.historyId,
                    restriction,
                ],
                ),
            );

            // 6. Chuẩn hóa dữ liệu trả về
            const items = histories.map(
                (history) => {
                const restriction =
                    restrictionMap.get(history.id);

                return {
                    id: history.id,

                    postId: history.postId,

                    action: history.action,

                    actor: {
                    id: history.actorId,
                    role: history.actor.role,
                    username: history.actor.username,
                    fullName: history.actor.fullName,
                    },

                    submissionId: history.submissionId,

                    submission: history.submission
                    ? {
                        id: history.submission.id,

                        submissionType:
                            history.submission.submissionType,

                        submittedContentVersion:
                            history.submission.submittedContentVersion,

                        submittedAt:
                            history.submission.submittedAt,

                        reviewedAt:
                            history.submission.reviewedAt,
                        }
                    : null,

                    previousState:
                    history.previousState,

                    newState:
                    history.newState,

                    reason: history.reason,

                    note: history.note,

                    restriction: restriction
                    ? {
                        id: restriction.id,

                        source: restriction.source,

                        reportId: restriction.reportId,

                        reason: restriction.reason,

                        createdAt: restriction.createdAt,

                        resolvedAt:
                            restriction.resolvedAt,

                        isActive:
                            restriction.resolvedAt === null,
                        }
                    : null,

                    createdAt: history.createdAt,
                };
                },
            );

            // 7. Trả về kết quả phân trang
            return {
                items,

                pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(
                    total / limit,
                ),
                },
            };
            },
        );
        }
    
    private async lockPostForModeration(
    manager: EntityManager,
    postId: string,
    version: {
        contentVersion: string;
        restrictionVersion: string;
    },
    ): Promise<Post> {
    const post = await manager
        .getRepository(Post)
        .findOne({
        where: {
            id: postId,
        },

        withDeleted: true,

        lock: {
            mode: 'pessimistic_write',
        },
        });

    if (!post) {
        throw new NotFoundException(
        'Không tìm thấy bài đăng.',
        );
    }

    if (post.isDeleted) {
        throw new ConflictException(
        'Bài đăng đã bị xóa, không thể thực hiện kiểm duyệt.',
        );
    }

    if (
        post.contentVersion !== version.contentVersion ||
        post.restrictionVersion !== version.restrictionVersion
    ) {
        throw new ConflictException(
        'Thông tin bài đăng đã thay đổi. Vui lòng tải lại dữ liệu.',
        );
    }

    return post;
    }

    private async getCurrentReviewSubmission(
    manager: EntityManager,
    postId: string,
    submissionId: string,
    ): Promise<ModerationSubmission> {
    const submission = await manager
        .getRepository(ModerationSubmission)
        .findOne({
        where: {
            postId,
            reviewedAt: IsNull(),
        },
        });

    if (!submission) {
        throw new ConflictException(
        'Bài đăng không có phiếu gửi kiểm duyệt đang chờ xử lý.',
        );
    }

    if (submission.id !== submissionId) {
        throw new ConflictException(
        'Phiếu gửi kiểm duyệt đã thay đổi. Vui lòng tải lại dữ liệu.',
        );
    }

    return submission;
    }

    async approvePost(
    adminId: string,
    postId: string,
    dto: ApprovePostDto,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Kiểm tra quyền Admin
        await this.validateAdmin(
            manager,
            adminId,
        );

        // 2. Khóa bài đăng và kiểm tra phiên bản
        const post =
            await this.lockPostForModeration(
            manager,
            postId,
            dto,
            );

        // 3. Kiểm tra điều kiện phê duyệt
        if (!canApprovePost(post)) {
            throw new ConflictException(
            'Bài đăng không ở trạng thái chờ kiểm duyệt.',
            );
        }

        // 4. Kiểm tra phiếu gửi kiểm duyệt
        const submission =
            await this.getCurrentReviewSubmission(
            manager,
            postId,
            dto.submissionId,
            );

        // 5. Chuẩn bị Repository
        const postRepository =
            manager.getRepository(Post);

        const submissionRepository =
            manager.getRepository(
            ModerationSubmission,
            );

        const historyRepository =
            manager.getRepository(
            ModerationHistory,
            );

        // 6. Lưu trạng thái trước phê duyệt
        const previousState =
            snapshotPostState(post);

        const reviewedAt = new Date();

        // 7. Cập nhật trạng thái kiểm duyệt
        post.moderationStatus =
            ModerationStatus.APPROVED;

        // 8. Kết thúc hạn chế nếu bài đăng
        // đang bị hạn chế
        if (
            post.restrictionStatus ===
            RestrictionStatus.RESTRICTED
        ) {
            const updateResult = await manager
            .getRepository(PostRestriction)
            .update(
                {
                postId,
                resolvedAt: IsNull(),
                },
                {
                resolvedAt: reviewedAt,
                },
            );

            if (!updateResult.affected) {
            throw new ConflictException(
                'Thông tin hạn chế của bài đăng không nhất quán.',
            );
            }

            post.restrictionStatus =
            RestrictionStatus.UNRESTRICTED;

            post.restrictionVersion = (
            BigInt(post.restrictionVersion) +
            BigInt(1)
            ).toString();
        }

        // 9. Lưu trạng thái bài đăng
        await postRepository.save(post);

        // 10. Kết thúc phiếu gửi kiểm duyệt
        submission.reviewedAt = reviewedAt;

        await submissionRepository.save(
            submission,
        );

        // 11. Lấy trạng thái sau phê duyệt
        const newState =
            snapshotPostState(post);

        // 12. Tạo lịch sử kiểm duyệt
        const history =
            historyRepository.create({
            postId,

            submissionId: submission.id,

            actorId: adminId,

            action: ModerationAction.APPROVE,

            previousState,

            newState,

            reason: null,

            note: dto.note?.trim() || null,

            createdAt: reviewedAt,
            });

        const savedHistory =
            await historyRepository.save(history);

        // 13. Trả về kết quả
        return {
            id: post.id,

            ...newState,

            contentVersion:
            post.contentVersion,

            restrictionVersion:
            post.restrictionVersion,

            submissionId: submission.id,

            historyId: savedHistory.id,

            reviewedAt,

            currentSubmission: null,
        };
        },
    );
    }

    async rejectPost(
    adminId: string,
    postId: string,
    dto: RejectPostDto,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Kiểm tra quyền Admin
        await this.validateAdmin(
            manager,
            adminId,
        );

        // 2. Kiểm tra lý do từ chối
        const reason = dto.reason?.trim();

        if (
            !reason ||
            Array.from(reason).length > 1000
        ) {
            throw new BadRequestException(
            'Lý do từ chối phải có từ 1 đến 1000 ký tự.',
            );
        }

        // 3. Khóa bài đăng và kiểm tra phiên bản
        const post =
            await this.lockPostForModeration(
            manager,
            postId,
            dto,
            );

        // 4. Kiểm tra điều kiện từ chối
        if (!canRejectPost(post)) {
            throw new ConflictException(
            'Bài đăng không ở trạng thái chờ kiểm duyệt.',
            );
        }

        // 5. Kiểm tra phiếu gửi kiểm duyệt
        const submission =
            await this.getCurrentReviewSubmission(
            manager,
            postId,
            dto.submissionId,
            );

        // 6. Chuẩn bị Repository
        const postRepository =
            manager.getRepository(Post);

        const submissionRepository =
            manager.getRepository(
            ModerationSubmission,
            );

        const historyRepository =
            manager.getRepository(
            ModerationHistory,
            );

        // 7. Lưu trạng thái trước từ chối
        const previousState =
            snapshotPostState(post);

        const reviewedAt = new Date();

        // 8. Cập nhật trạng thái kiểm duyệt
        post.moderationStatus =
            ModerationStatus.REJECTED;

        await postRepository.save(post);

        // 9. Kết thúc phiếu gửi kiểm duyệt
        submission.reviewedAt = reviewedAt;

        await submissionRepository.save(
            submission,
        );

        // 10. Lấy trạng thái sau từ chối
        const newState =
            snapshotPostState(post);

        // 11. Tạo lịch sử kiểm duyệt
        const history =
            historyRepository.create({
            postId,

            submissionId: submission.id,

            actorId: adminId,

            action: ModerationAction.REJECT,

            previousState,

            newState,

            reason,

            note: null,

            createdAt: reviewedAt,
            });

        const savedHistory =
            await historyRepository.save(
            history,
            );

        // 12. Trả về kết quả
        return {
            id: post.id,

            ...newState,

            contentVersion:
            post.contentVersion,

            restrictionVersion:
            post.restrictionVersion,

            submissionId: submission.id,

            historyId: savedHistory.id,

            reviewedAt,

            currentSubmission: null,
        };
        },
    );
    }


    async restrictPost(
    adminId: string,
    postId: string,
    dto: RestrictPostDto,
    ) {
    return this.dataSource.transaction(async (manager) => {
        // 1. Validate administrator
        await this.validateAdmin(manager, adminId);

        // 2. Validate restriction reason
        const reason = dto.reason?.trim();

        if (!reason || Array.from(reason).length > 1000) {
        throw new BadRequestException(
            'Lý do hạn chế phải có từ 1 đến 1000 ký tự.',
        );
        }

        // 3. Lock post and validate versions
        const post = await this.lockPostForModeration(
        manager,
        postId,
        dto,
        );

        // 4. Validate restriction conditions
        if (!canDirectlyRestrictPost(post)) {
        throw new ConflictException(
            'Bài đăng không đủ điều kiện để hạn chế.',
        );
        }

        // 5. Get transaction repositories
        const postRepository =
        manager.getRepository(Post);

        const historyRepository =
        manager.getRepository(ModerationHistory);

        const restrictionRepository =
        manager.getRepository(PostRestriction);

        // 6. Snapshot previous state
        const previousState = snapshotPostState(post);

        const restrictedAt = new Date();

        // 7. Update restriction state
        post.restrictionStatus =
        RestrictionStatus.RESTRICTED;

        post.restrictionVersion = (
        BigInt(post.restrictionVersion) + BigInt(1)
        ).toString();

        await postRepository.save(post);

        // 8. Snapshot new state
        const newState = snapshotPostState(post);

        // 9. Create moderation history
        const history = historyRepository.create({
        postId: post.id,
        submissionId: null,
        actorId: adminId,
        action: ModerationAction.RESTRICT,
        previousState,
        newState,
        reason,
        note: null,
        createdAt: restrictedAt,
        });

        const savedHistory =
        await historyRepository.save(history);

        // 10. Create post restriction record
        const restriction =
        restrictionRepository.create({
            postId: post.id,
            historyId: savedHistory.id,
            source: RestrictionSource.DIRECT,
            reportId: null,
            reason,
            createdAt: restrictedAt,
            resolvedAt: null,
        });

        const savedRestriction =
        await restrictionRepository.save(restriction);

        // 11. Return result
        return {
        id: post.id,
        ...newState,
        contentVersion: post.contentVersion,
        restrictionVersion: post.restrictionVersion,
        submissionId: null,
        historyId: savedHistory.id,
        restrictionId: savedRestriction.id,
        restrictedAt,
        currentSubmission: null,
        };
    });
    }

    async bulkReview(
    adminId: string,
    dto: BulkReviewDto,
    ) {
    // 1. Validate administrator
    await this.validateAdmin(
        this.dataSource.manager,
        adminId,
    );

    // 2. Validate common request data
    if (
        dto.action !== 'APPROVE' &&
        dto.action !== 'REJECT'
    ) {
        throw new BadRequestException(
        'Thao tác kiểm duyệt hàng loạt không hợp lệ.',
        );
    }

    if (
        !Array.isArray(dto.items) ||
        dto.items.length < 1 ||
        dto.items.length > 100
    ) {
        throw new BadRequestException(
        'Danh sách kiểm duyệt phải có từ 1 đến 100 bài đăng.',
        );
    }

    const postIds = dto.items.map(
        (item) => item.postId,
    );

    if (
        new Set(postIds).size !== postIds.length
    ) {
        throw new BadRequestException(
        'Danh sách bài đăng không được trùng lặp.',
        );
    }

    // 3. Validate common note and reason
    const note = dto.note?.trim();
    const reason = dto.reason?.trim();

    if (dto.action === 'APPROVE') {
        if (
        dto.reason !== undefined &&
        dto.reason !== null
        ) {
        throw new BadRequestException(
            'Không được nhập lý do từ chối khi phê duyệt hàng loạt.',
        );
        }

        if (
        note &&
        Array.from(note).length > 1000
        ) {
        throw new BadRequestException(
            'Ghi chú không được vượt quá 1000 ký tự.',
        );
        }
    }

    if (dto.action === 'REJECT') {
        if (
        dto.note !== undefined &&
        dto.note !== null
        ) {
        throw new BadRequestException(
            'Không được nhập ghi chú phê duyệt khi từ chối hàng loạt.',
        );
        }

        if (
        !reason ||
        Array.from(reason).length > 1000
        ) {
        throw new BadRequestException(
            'Lý do từ chối phải có từ 1 đến 1000 ký tự.',
        );
        }
    }

    // 4. Define individual review result
    type ReviewData =
        | Awaited<
            ReturnType<
            ModerationService['approvePost']
            >
        >
        | Awaited<
            ReturnType<
            ModerationService['rejectPost']
            >
        >;

    const results: Array<{
        postId: string;
        success: boolean;
        processed: boolean;
        statusCode: number;
        message: string;
        data: ReviewData | null;
    }> = [];

    let permissionLost = false;

    // 5. Process each post independently
    for (const item of dto.items) {
        if (permissionLost) {
        results.push({
            postId: item.postId,
            success: false,
            processed: false,
            statusCode: HttpStatus.FORBIDDEN,
            message:
            'Bài đăng chưa được xử lý do quyền kiểm duyệt không còn hiệu lực.',
            data: null,
        });

        continue;
        }

        try {
        const version = {
            contentVersion:
            item.contentVersion,
            restrictionVersion:
            item.restrictionVersion,
            submissionId:
            item.submissionId,
        };

        let data: ReviewData;

        if (dto.action === 'APPROVE') {
            data = await this.approvePost(
            adminId,
            item.postId,
            {
                ...version,
                note: note || undefined,
            },
            );
        } else {
            data = await this.rejectPost(
            adminId,
            item.postId,
            {
                ...version,
                reason: reason!,
            },
            );
        }

        results.push({
            postId: item.postId,
            success: true,
            processed: true,
            statusCode: HttpStatus.OK,
            message:
            dto.action === 'APPROVE'
                ? 'Phê duyệt bài đăng thành công.'
                : 'Từ chối bài đăng thành công.',
            data,
        });
        } catch (error) {
        const statusCode =
            error instanceof HttpException
            ? error.getStatus()
            : HttpStatus.INTERNAL_SERVER_ERROR;

        const message =
            error instanceof HttpException &&
            statusCode < 500
            ? error.message
            : 'Không thể hoàn thành kiểm duyệt bài đăng.';

        if (
            statusCode === HttpStatus.FORBIDDEN ||
            statusCode === HttpStatus.UNAUTHORIZED
        ) {
            permissionLost = true;
        }

        if (statusCode >= 500) {
            new Logger(
            ModerationService.name,
            ).error(
            `Bulk moderation failed for post ${item.postId}.`,
            error instanceof Error
                ? error.stack
                : undefined,
            );
        }

        results.push({
            postId: item.postId,
            success: false,
            processed: true,
            statusCode,
            message,
            data: null,
        });
        }
    }

    // 6. Summarize results
    const successCount = results.filter(
        (item) => item.success,
    ).length;

    const failedCount =
        results.length - successCount;

    const notProcessedCount =
        results.filter(
        (item) => !item.processed,
        ).length;

    return {
        action: dto.action,
        total: results.length,
        successCount,
        failedCount,
        notProcessedCount,
        results,
    };
    }

}