import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
  In,
  FindOptionsWhere,
  ILike,
} from 'typeorm';

import {
  Account,
  RentalType,
  Province,
  Ward,
  Amenity,
  Post,
  PostImage,
  PostAmenity,
  ModerationSubmission,
  ModerationHistory,
  PostRestriction,
} from '../../entities';

import {
  AccountRole,
  AccountStatus,
  ModerationAction,
  ModerationSubmissionType,
  VisibilityStatus,
  RentalStatus,
} from '../../common/enums';

import {
  createInitialPostState,
  snapshotPostState,
  resolvePostEditTransition,
  canHidePost,
  canShowPost,
  canChangeRentalStatus,
  canDeletePost,
  resolvePostResubmitTransition,
} from '../../common/utils/post-state.util';

import {
  FileStorageService,
  UploadedPostImage,
} from '../image/services/file-storage.service';

import {
  CreatePostDto,
  PostContentDto,
  PostQueryDto,
  PostHistoryQueryDto,
  UpdatePostDto,
} from './dto';

import { validate } from 'class-validator';

@Injectable()
export class PostService {
  private readonly logger = new Logger(PostService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly fileStorageService: FileStorageService,
  ) {}

  // ==================================================
  // 1. Create post
  // ==================================================

  async createPost(
    ownerId: string,
    dto: CreatePostDto,
    files: UploadedPostImage[],
  ) {
    const images = files ?? [];

    // 1. Validate image count and cover image
    this.fileStorageService.validateImageCount(
      images.length,
    );

    this.validateCoverIndex(
      dto.coverIndex,
      images.length,
    );

    // Validate all images before saving any files
    for (const image of images) {
      this.fileStorageService.validateImage(image);
    }

    // Track newly created files for cleanup
    const savedFilePaths: string[] = [];

    try {
      return await this.dataSource.transaction(
        async (manager) => {
          // 2. Validate post owner
          await this.validateOwner(
            manager,
            ownerId,
          );

          // 3. Validate catalog references
          await this.validateCatalogReferences(
            manager,
            dto,
          );

          // 4. Create post
          const postRepository =
            manager.getRepository(Post);

          const post = await postRepository.save(
            postRepository.create({
              ownerId,
              ...this.buildPostContent(dto),
              ...createInitialPostState(),
              contentVersion: '1',
              restrictionVersion: '0',
              deletedAt: null,
            }),
          );

          // 5. Save post images
          const postImages =
            await this.savePostImages(
              manager,
              post.id,
              images,
              dto.coverIndex,
              savedFilePaths,
            );

          // 6. Save post amenities
          await this.savePostAmenities(
            manager,
            post.id,
            dto.amenityIds ?? [],
          );

          // 7. Create initial moderation submission
          const submissionRepository =
            manager.getRepository(
              ModerationSubmission,
            );

          const submission =
            await submissionRepository.save(
              submissionRepository.create({
                postId: post.id,
                submissionType:
                  ModerationSubmissionType.NEW,
                submittedContentVersion:
                  post.contentVersion,
                reviewedAt: null,
              }),
            );

          // 8. Create moderation history
          const historyRepository =
            manager.getRepository(
              ModerationHistory,
            );

          await historyRepository.save(
            historyRepository.create({
              postId: post.id,
              submissionId: submission.id,
              actorId: ownerId,
              action: ModerationAction.SUBMIT,
              previousState: null,
              newState: snapshotPostState(post),
              reason: null,
              note: null,
            }),
          );

          // 9. Build response
          return {
            id: post.id,
            ownerId: post.ownerId,

            rentalTypeId: post.rentalTypeId,
            provinceId: dto.provinceId,
            wardId: post.wardId,

            title: post.title,
            description: post.description,
            addressDetail: post.addressDetail,
            area: post.area,

            rentPrice: post.rentPrice,
            deposit: post.deposit,
            electricityPrice:
              post.electricityPrice,
            waterPrice: post.waterPrice,
            otherCosts: post.otherCosts,

            contactName: post.contactName,
            contactPhone: post.contactPhone,
            zaloPhone: post.zaloPhone,

            ...snapshotPostState(post),

            contentVersion: post.contentVersion,
            restrictionVersion:
              post.restrictionVersion,

            amenityIds: dto.amenityIds ?? [],

            images: postImages.map((image) =>
              this.mapPostImage(image),
            ),

            moderationSubmission: {
              id: submission.id,
              submissionType:
                submission.submissionType,
              submittedContentVersion:
                submission.submittedContentVersion,
              submittedAt: submission.submittedAt,
              reviewedAt: submission.reviewedAt,
            },

            createdAt: post.createdAt,
            updatedAt: post.updatedAt,
          };
        },
      );
    } catch (error) {
      // Database transaction has failed.
      // Remove only files created by this request.
      await this.cleanupSavedFiles(
        savedFilePaths,
      );

      throw error;
    }
  }

  // ==================================================
  // 2. Validate post owner
  // ==================================================

  private async validateOwner(
    manager: EntityManager,
    ownerId: string,
  ): Promise<void> {
    const owner = await manager
      .getRepository(Account)
      .findOneBy({
        id: ownerId,
      });

    if (
      !owner ||
      owner.role !== AccountRole.USER ||
      owner.status !== AccountStatus.ACTIVE
    ) {
      throw new ForbiddenException(
        'Tài khoản không có quyền tạo bài đăng.',
      );
    }
  }

  // ==================================================
  // 3. Validate catalog references
  // ==================================================

  private async validateCatalogReferences(
    manager: EntityManager,
    dto: PostContentDto,
  ): Promise<void> {
    const rentalType = await manager
      .getRepository(RentalType)
      .findOneBy({
        id: dto.rentalTypeId,
      });

    if (!rentalType) {
      throw new BadRequestException(
        'Loại hình cho thuê không tồn tại.',
      );
    }

    const province = await manager
      .getRepository(Province)
      .findOneBy({
        id: dto.provinceId,
      });

    if (!province) {
      throw new BadRequestException(
        'Tỉnh/thành phố không tồn tại.',
      );
    }

    const ward = await manager
      .getRepository(Ward)
      .findOneBy({
        id: dto.wardId,
        provinceId: dto.provinceId,
      });

    if (!ward) {
      throw new BadRequestException(
        'Xã/phường không tồn tại hoặc không thuộc tỉnh/thành phố đã chọn.',
      );
    }

    const amenityIds = dto.amenityIds ?? [];

    if (amenityIds.length === 0) {
      return;
    }

    const uniqueAmenityIds = [
      ...new Set(amenityIds),
    ];

    if (
      uniqueAmenityIds.length !== amenityIds.length
    ) {
      throw new BadRequestException(
        'Danh sách tiện ích không được trùng lặp.',
      );
    }

    const amenities = await manager
      .getRepository(Amenity)
      .findBy({
        id: In(uniqueAmenityIds),
      });

    if (
      amenities.length !== uniqueAmenityIds.length
    ) {
      throw new BadRequestException(
        'Danh sách tiện ích chứa tiện ích không tồn tại.',
      );
    }
  }

  // ==================================================
  // 4. Build post content
  // ==================================================

  private buildPostContent(
    dto: PostContentDto,
  ) {
    return {
      rentalTypeId: dto.rentalTypeId,
      wardId: dto.wardId,

      title: dto.title,
      description: dto.description,
      addressDetail: dto.addressDetail,
      area: dto.area,

      rentPrice: dto.rentPrice,
      deposit: dto.deposit ?? null,
      electricityPrice:
        dto.electricityPrice ?? null,
      waterPrice: dto.waterPrice ?? null,
      otherCosts: dto.otherCosts ?? null,

      contactName: dto.contactName ?? null,
      contactPhone: dto.contactPhone,
      zaloPhone: dto.zaloPhone ?? null,
    };
  }

  // ==================================================
  // 5. Validate cover image
  // ==================================================

  private validateCoverIndex(
    coverIndex: number,
    imageCount: number,
  ): void {
    if (
      !Number.isInteger(coverIndex) ||
      coverIndex < 0 ||
      coverIndex >= imageCount
    ) {
      throw new BadRequestException(
        'Ảnh đại diện không hợp lệ.',
      );
    }
  }

  // ==================================================
  // 6. Save post images
  // ==================================================

  private async savePostImages(
    manager: EntityManager,
    postId: string,
    files: UploadedPostImage[],
    coverIndex: number,
    savedFilePaths: string[],
  ): Promise<PostImage[]> {
    const repository =
      manager.getRepository(PostImage);

    const postImages: PostImage[] = [];

    for (
      let index = 0;
      index < files.length;
      index++
    ) {
      const filePath =
        await this.fileStorageService.saveImage(
          files[index],
        );

      savedFilePaths.push(filePath);

      postImages.push(
        repository.create({
          postId,
          filePath,
          isCover: index === coverIndex,
          displayOrder: index + 1,
        }),
      );
    }

    return repository.save(postImages);
  }

  // ==================================================
  // 7. Save post amenities
  // ==================================================

  private async savePostAmenities(
    manager: EntityManager,
    postId: string,
    amenityIds: string[],
  ): Promise<void> {
    if (amenityIds.length === 0) {
      return;
    }

    const repository =
      manager.getRepository(PostAmenity);

    const postAmenities = amenityIds.map(
      (amenityId) =>
        repository.create({
          postId,
          amenityId,
        }),
    );

    await repository.save(postAmenities);
  }

  // ==================================================
  // 8. Map image response
  // ==================================================

  private mapPostImage(image: PostImage) {
    return {
      id: image.id,
      imageUrl: `/api/images/${image.id}`,
      isCover: image.isCover,
      displayOrder: image.displayOrder,
    };
  }

  // ==================================================
  // 9. Cleanup files after failure
  // ==================================================

  private async cleanupSavedFiles(
    filePaths: string[],
  ): Promise<void> {
    for (const filePath of filePaths) {
      try {
        await this.fileStorageService.removeImage(
          filePath,
        );
      } catch {
        this.logger.error(
          'Không thể dọn dẹp hình ảnh sau khi tạo bài đăng thất bại.',
        );
      }
    }
  }

// ==================================================
// 10. Get personal posts
// ==================================================

async getMyPosts(
    ownerId: string,
    query: PostQueryDto,
    ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const where: FindOptionsWhere<Post> = {
        ownerId,
        isDeleted: false,
    };

    // Search by title
    if (query.keyword?.trim()) {
        const keyword = query.keyword
        .trim()
        .replace(/[\\%_]/g, '\\$&');

        where.title = ILike(`%${keyword}%`);
    }

    // Filter by rental type
    if (query.rentalTypeId) {
        where.rentalTypeId = query.rentalTypeId;
    }

    // Filter by moderation status
    if (query.moderationStatus) {
        where.moderationStatus =
        query.moderationStatus;
    }

    // Filter by visibility status
    if (query.visibilityStatus) {
        where.visibilityStatus =
        query.visibilityStatus;
    }

    // Filter by restriction status
    if (query.restrictionStatus) {
        where.restrictionStatus =
        query.restrictionStatus;
    }

    // Filter by rental status
    if (query.rentalStatus) {
        where.rentalStatus =
        query.rentalStatus;
    }

    const postRepository =
        this.dataSource.getRepository(Post);

    const [posts, total] =
        await postRepository.findAndCount({
        where,

        relations: {
            rentalType: true,
            ward: {
            province: true,
            },
        },

        order: {
            createdAt: 'DESC',
            id: 'DESC',
        },

        skip: (page - 1) * limit,
        take: limit,
        });

    // Load cover images for all posts on the page
    const postIds = posts.map(
        (post) => post.id,
    );

    const coverImages =
        postIds.length === 0
        ? []
        : await this.dataSource
            .getRepository(PostImage)
            .findBy({
                postId: In(postIds),
                isCover: true,
            });

    const coverImageMap = new Map(
        coverImages.map((image) => [
        image.postId,
        image,
        ]),
    );

    const items = posts.map((post) => {
        const coverImage =
        coverImageMap.get(post.id);

        return {
        id: post.id,
        title: post.title,

        rentalTypeId: post.rentalTypeId,
        rentalTypeName: post.rentalType.name,

        area: post.area,
        rentPrice: post.rentPrice,

        wardId: post.wardId,
        wardName: post.ward.name,

        provinceId: post.ward.provinceId,
        provinceName: post.ward.province.name,

        addressDetail: post.addressDetail,

        ...snapshotPostState(post),

        contentVersion: post.contentVersion,
        restrictionVersion:
            post.restrictionVersion,

        coverImage: coverImage
            ? this.mapPostImage(coverImage)
            : null,

        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        };
    });

    return {
        items,
        pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        },
    };
    }

// ==================================================
// 11. Find owned post
// ==================================================

    private async findOwnedPost(
    ownerId: string,
    postId: string,
    ): Promise<Post> {
    const post = await this.dataSource
        .getRepository(Post)
        .findOne({
        where: {
            id: postId,
            ownerId,
            isDeleted: false,
        },

        relations: {
            rentalType: true,
            ward: {
            province: true,
            },
        },
        });

    if (!post) {
        throw new NotFoundException(
        'Bài đăng không tồn tại hoặc không thuộc quyền quản lý của bạn.',
        );
    }

    return post;
    }

// ==================================================
// 12. Get personal post detail
// ==================================================

    async getMyPostDetail(
    ownerId: string,
    postId: string,
    ) {
    const post = await this.findOwnedPost(
        ownerId,
        postId,
    );

    const [
        images,
        postAmenities,
        latestSubmission,
        latestReview,
        restrictions,
    ] = await Promise.all([
        // Post images
        this.dataSource
        .getRepository(PostImage)
        .find({
            where: {
            postId,
            },
            order: {
            displayOrder: 'ASC',
            },
        }),

        // Post amenities
        this.dataSource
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
        }),

        // Latest moderation submission
        this.dataSource
        .getRepository(ModerationSubmission)
        .findOne({
            where: {
            postId,
            },
            order: {
            submittedAt: 'DESC',
            id: 'DESC',
            },
        }),

        // Latest approval or rejection
        this.dataSource
        .getRepository(ModerationHistory)
        .findOne({
            where: {
            postId,
            action: In([
                ModerationAction.APPROVE,
                ModerationAction.REJECT,
            ]),
            },
            order: {
            createdAt: 'DESC',
            id: 'DESC',
            },
        }),

        // Active and resolved restrictions
        this.dataSource
        .getRepository(PostRestriction)
        .find({
            where: {
            postId,
            },
            order: {
            createdAt: 'DESC',
            id: 'DESC',
            },
        }),
    ]);

    const restrictionItems = restrictions.map(
        (restriction) => ({
        id: restriction.id,
        source: restriction.source,
        reason: restriction.reason,
        createdAt: restriction.createdAt,
        resolvedAt: restriction.resolvedAt,
        }),
    );

    return {
        id: post.id,
        ownerId: post.ownerId,

        // General information
        title: post.title,
        description: post.description,

        // Rental type
        rentalTypeId: post.rentalTypeId,
        rentalTypeName: post.rentalType.name,

        // Address
        provinceId: post.ward.provinceId,
        provinceName: post.ward.province.name,

        wardId: post.wardId,
        wardName: post.ward.name,

        addressDetail: post.addressDetail,

        // Property characteristics
        area: post.area,

        // Rental costs
        rentPrice: post.rentPrice,
        deposit: post.deposit,
        electricityPrice: post.electricityPrice,
        waterPrice: post.waterPrice,
        otherCosts: post.otherCosts,

        // Contact information
        contactName: post.contactName,
        contactPhone: post.contactPhone,
        zaloPhone: post.zaloPhone,

        // Post statuses
        ...snapshotPostState(post),

        // Version control
        contentVersion: post.contentVersion,
        restrictionVersion:
        post.restrictionVersion,

        // Images
        images: images.map((image) =>
        this.mapPostImage(image),
        ),

        // Amenities
        amenityIds: postAmenities.map(
        (item) => item.amenityId,
        ),

        amenities: postAmenities.map((item) => ({
        id: item.amenityId,
        name: item.amenity.name,
        })),

        // Latest moderation submission
        moderationSubmission: latestSubmission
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

        // Most recent review result
        latestReview: latestReview
        ? this.mapModerationHistory(latestReview)
        : null,

        // Restriction reasons
        activeRestrictions: restrictionItems.filter(
        (item) => item.resolvedAt === null,
        ),

        resolvedRestrictions: restrictionItems.filter(
        (item) => item.resolvedAt !== null,
        ),

        // Timestamps
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
    };
    }

// ==================================================
// 13. Get personal moderation history
// ==================================================

    async getMyPostModerationHistory(
    ownerId: string,
    postId: string,
    query: PostHistoryQueryDto,
    ) {
    // Verify post ownership
    await this.findOwnedPost(
        ownerId,
        postId,
    );

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const [histories, total] =
  await this.dataSource
    .getRepository(ModerationHistory)
    .findAndCount({
      where: {
        postId,
      },

      relations: {
        submission: true,
      },

      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },

      skip: (page - 1) * limit,
      take: limit,
    });

    return {
        items: histories.map((history) =>
        this.mapModerationHistory(history),
        ),

        pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        },
    };
    }

// ==================================================
// 14. Map moderation history for post owner
// ==================================================

    private mapModerationHistory(
    history: ModerationHistory,
    ) {
    return {
        id: history.id,
        submissionId: history.submissionId,

        submissionType:
        history.submission?.submissionType ?? null,

        action: history.action,
        previousState: history.previousState,
        newState: history.newState,

        reason: history.reason,
        note: history.note,

        createdAt: history.createdAt,
    };
    }

    // ==================================================
    // 15. Update post
    // ==================================================

    async updatePost(
    ownerId: string,
    postId: string,
    dto: UpdatePostDto,
    files: UploadedPostImage[],
    ) {
    const newFiles = files ?? [];

    const savedFilePaths: string[] = [];
    const removedFilePaths: string[] = [];

    const result = await this.dataSource
        .transaction(async (manager) => {
        // 1. Verify owner
        await this.validateOwner(
            manager,
            ownerId,
        );

        // 2. Lock post for update
        const post =
            await this.findOwnedPostForUpdate(
            manager,
            ownerId,
            postId,
            );

        // 3. Validate content version
        if (
            post.contentVersion !==
            dto.contentVersion
        ) {
            throw new ConflictException(
            'Nội dung bài đăng đã thay đổi. Vui lòng tải lại thông tin.',
            );
        }

        // 4. Validate catalog references
        await this.validateCatalogReferences(
            manager,
            dto,
        );

        // 5. Load current images
        const imageRepository =
            manager.getRepository(PostImage);

        const currentImages =
            await imageRepository.find({
            where: {
                postId,
            },
            order: {
                displayOrder: 'ASC',
            },
            });

        // 6. Load current amenities
        const amenityRepository =
            manager.getRepository(PostAmenity);

        const currentAmenities =
            await amenityRepository.findBy({
            postId,
            });

        const nextAmenityIds =
            dto.amenityIds ?? [];

        // 7. Validate final image list
        this.validateEditImages(
            dto,
            currentImages,
            newFiles,
        );

        // 8. Detect actual changes
        const nextContent =
            this.buildPostContent(dto);

        const contentChanged =
            this.hasPostContentChanged(
            post,
            nextContent,
            );

        const amenitiesChanged =
            this.haveAmenitiesChanged(
            currentAmenities.map(
                (item) => item.amenityId,
            ),
            nextAmenityIds,
            );

        const imagesChanged =
            this.haveImagesChanged(
            currentImages,
            dto.imageRefs,
            dto.coverIndex,
            );

        const hasContentChanged =
            contentChanged ||
            amenitiesChanged ||
            imagesChanged;

        // 9. No actual content change
        if (!hasContentChanged) {
            return {
            id: post.id,

            ...snapshotPostState(post),

            contentVersion:
                post.contentVersion,

            restrictionVersion:
                post.restrictionVersion,

            contentChanged: false,
            moderationResubmitted: false,

            images: currentImages.map(
                (image) =>
                this.mapPostImage(image),
            ),

            updatedAt: post.updatedAt,
            };
        }

        // 10. Resolve state transition
        const previousState =
            snapshotPostState(post);

        const transition =
            resolvePostEditTransition(
            post,
            true,
            );

        if (!transition) {
            throw new ConflictException(
            'Bài đăng không đáp ứng điều kiện chỉnh sửa.',
            );
        }

        // 11. Update images if necessary
        let updatedImages = currentImages;

        if (imagesChanged) {
            updatedImages =
            await this.replacePostImages(
                manager,
                postId,
                currentImages,
                dto,
                newFiles,
                savedFilePaths,
                removedFilePaths,
            );
        }

        // 12. Update amenities if necessary
        if (amenitiesChanged) {
            await amenityRepository.delete({
            postId,
            });

            await this.savePostAmenities(
            manager,
            postId,
            nextAmenityIds,
            );
        }

        // 13. Update content
        Object.assign(
            post,
            nextContent,
            transition.nextState,
        );

        if (
            transition.incrementContentVersion
        ) {
            post.contentVersion = (
            BigInt(post.contentVersion) +
            BigInt(1)
            ).toString();
        }

        const updatedPost = await manager
            .getRepository(Post)
            .save(post);

        // 14. Create new submission if required
        if (transition.submissionType) {
            await this.recordResubmission(
            manager,
            updatedPost,
            ownerId,
            previousState,
            transition.submissionType,
            );
        }

        // 15. Build response
        return {
            id: updatedPost.id,

            ...snapshotPostState(updatedPost),

            contentVersion:
            updatedPost.contentVersion,

            restrictionVersion:
            updatedPost.restrictionVersion,

            contentChanged: true,

            moderationResubmitted:
            transition.submissionType !== null,

            submissionType:
            transition.submissionType,

            images: updatedImages.map(
            (image) =>
                this.mapPostImage(image),
            ),

            updatedAt: updatedPost.updatedAt,
        };
        })
        .catch(async (error) => {
        // Rollback database changes and
        // remove newly uploaded files.
        await this.cleanupSavedFiles(
            savedFilePaths,
        );

        throw error;
        });

    // Remove old files only after commit.
    await this.cleanupSavedFiles(
        removedFilePaths,
    );

    return result;
    }


    // ==================================================
    // 16. Find owned post for update
    // ==================================================

    private async findOwnedPostForUpdate(
    manager: EntityManager,
    ownerId: string,
    postId: string,
    ): Promise<Post> {
    const post = await manager
        .getRepository(Post)
        .findOne({
        where: {
            id: postId,
            ownerId,
            isDeleted: false,
        },

        lock: {
            mode: 'pessimistic_write',
        },
        });

    if (!post) {
        throw new NotFoundException(
        'Bài đăng không tồn tại hoặc không thuộc quyền quản lý của bạn.',
        );
    }

    return post;
    }

    // ==================================================
    // 17. Validate edit images
    // ==================================================

    private validateEditImages(
    dto: UpdatePostDto,
    currentImages: PostImage[],
    newFiles: UploadedPostImage[],
    ): void {
    const refs = dto.imageRefs ?? [];

    this.fileStorageService.validateImageCount(
        refs.length,
    );

    this.validateCoverIndex(
        dto.coverIndex,
        refs.length,
    );

    if (new Set(refs).size !== refs.length) {
        throw new BadRequestException(
        'Danh sách hình ảnh không được trùng lặp.',
        );
    }

    const existingIds = new Set(
        currentImages.map(
        (image) => image.id,
        ),
    );

    const usedNewIndexes = new Set<number>();

    for (const ref of refs) {
        if (ref.startsWith('existing:')) {
        const imageId = ref.slice(
            'existing:'.length,
        );

        if (!existingIds.has(imageId)) {
            throw new BadRequestException(
            'Hình ảnh không thuộc bài đăng hiện tại.',
            );
        }

        continue;
        }

        if (/^new:[0-9]$/.test(ref)) {
        const index = Number(
            ref.slice('new:'.length),
        );

        if (
            index >= newFiles.length ||
            usedNewIndexes.has(index)
        ) {
            throw new BadRequestException(
            'Tham chiếu hình ảnh mới không hợp lệ.',
            );
        }

        usedNewIndexes.add(index);

        continue;
        }

        throw new BadRequestException(
        'Tham chiếu hình ảnh không hợp lệ.',
        );
    }

    // Every uploaded file must be referenced.
    if (
        usedNewIndexes.size !== newFiles.length
    ) {
        throw new BadRequestException(
        'Danh sách hình ảnh mới không khớp với dữ liệu tải lên.',
        );
    }

    for (const file of newFiles) {
        this.fileStorageService.validateImage(
        file,
        );
    }
    }

    // ==================================================
    // 18. Detect post content changes
    // ==================================================

    private hasPostContentChanged(
    post: Post,

    nextContent: ReturnType<
        PostService['buildPostContent']
    >,
    ): boolean {
    const numericFields = new Set<string>([
        'area',
        'rentPrice',
        'deposit',
        'electricityPrice',
        'waterPrice',
    ]);

    const keys = Object.keys(
        nextContent,
    ) as Array<keyof typeof nextContent>;

    return keys.some((key) => {
        const previousValue = post[key];
        const nextValue = nextContent[key];

        if (numericFields.has(key)) {
        return (
            this.normalizeNumericValue(
            previousValue,
            ) !==
            this.normalizeNumericValue(
            nextValue,
            )
        );
        }

        return previousValue !== nextValue;
    });
    }

    private normalizeNumericValue(
        value: string | null | undefined,
        ): string | null {
        if (
            value === null ||
            value === undefined
        ) {
            return null;
        }

        const [
            integerPart,
            decimalPart = '',
        ] = String(value).split('.');

        const normalizedInteger =
            integerPart.replace(
            /^0+(?=\d)/,
            '',
            ) || '0';

        const normalizedDecimal =
            decimalPart.replace(/0+$/, '');

        return normalizedDecimal
            ? `${normalizedInteger}.${normalizedDecimal}`
            : normalizedInteger;
        }

    // ==================================================
    // 19. Detect amenity changes
    // ==================================================

    private haveAmenitiesChanged(
    currentIds: string[],
    nextIds: string[],
    ): boolean {
    if (currentIds.length !== nextIds.length) {
        return true;
    }

    const currentSet = new Set(
        currentIds,
    );

    return nextIds.some(
        (id) => !currentSet.has(id),
    );
    }

    // ==================================================
    // 20. Detect image changes
    // ==================================================

    private haveImagesChanged(
    currentImages: PostImage[],
    imageRefs: string[],
    coverIndex: number,
    ): boolean {
    if (
        currentImages.length !==
        imageRefs.length
    ) {
        return true;
    }

    return imageRefs.some(
        (ref, index) => {
        const currentImage =
            currentImages[index];

        return (
            ref !==
            `existing:${currentImage.id}` ||

            currentImage.isCover !==
            (index === coverIndex)
        );
        },
    );
    }

    // ==================================================
    // 21. Replace post image list
    // ==================================================

    private async replacePostImages(
    manager: EntityManager,
    postId: string,
    currentImages: PostImage[],
    dto: UpdatePostDto,
    newFiles: UploadedPostImage[],
    savedFilePaths: string[],
    removedFilePaths: string[],
    ): Promise<PostImage[]> {
    const repository =
        manager.getRepository(PostImage);

    const existingImageMap = new Map(
        currentImages.map(
        (image) => [image.id, image],
        ),
    );

    const retainedIds = new Set<string>();

    const nextImages: PostImage[] = [];

    for (
        let index = 0;
        index < dto.imageRefs.length;
        index++
    ) {
        const ref = dto.imageRefs[index];

        let filePath: string;

        if (ref.startsWith('existing:')) {
        const imageId = ref.slice(
            'existing:'.length,
        );

        const existingImage =
            existingImageMap.get(imageId);

        if (!existingImage) {
            throw new BadRequestException(
            'Hình ảnh không hợp lệ.',
            );
        }

        retainedIds.add(imageId);

        filePath = existingImage.filePath;
        } else {
        const fileIndex = Number(
            ref.slice('new:'.length),
        );

        filePath =
            await this.fileStorageService
            .saveImage(
                newFiles[fileIndex],
            );

        savedFilePaths.push(filePath);
        }

        nextImages.push(
        repository.create({
            postId,
            filePath,
            displayOrder: index + 1,
            isCover:
            index === dto.coverIndex,
        }),
        );
    }

    // Track files no longer referenced.
    for (const image of currentImages) {
        if (!retainedIds.has(image.id)) {
        removedFilePaths.push(
            image.filePath,
        );
        }
    }

    // Replace image records inside transaction.
    await repository.delete({
        postId,
    });

    return repository.save(nextImages);
    }

    // ==================================================
    // 22. Record moderation resubmission
    // ==================================================

    private async recordResubmission(
    manager: EntityManager,
    post: Post,
    actorId: string,

    previousState: ReturnType<
        typeof snapshotPostState
    >,

    submissionType: ModerationSubmissionType,
    ): Promise<void> {
    const submissionRepository =
        manager.getRepository(
        ModerationSubmission,
        );

    const submission =
        await submissionRepository.save(
        submissionRepository.create({
            postId: post.id,
            submissionType,

            submittedContentVersion:
            post.contentVersion,

            reviewedAt: null,
        }),
        );

    const historyRepository =
        manager.getRepository(
        ModerationHistory,
        );

    await historyRepository.save(
        historyRepository.create({
        postId: post.id,
        submissionId: submission.id,
        actorId,

        action:
            ModerationAction.RESUBMIT,

        previousState,

        newState:
            snapshotPostState(post),

        reason: null,
        note: null,
        }),
    );
    }

    // ==================================================
    // 23. Update post visibility
    // ==================================================

    async updateVisibility(
    ownerId: string,
    postId: string,
    visibilityStatus: VisibilityStatus,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Verify account
        await this.validateOwner(
            manager,
            ownerId,
        );

        // 2. Find and lock owned post
        const post =
            await this.findOwnedPostForUpdate(
            manager,
            ownerId,
            postId,
            );

        // 3. Validate state transition
        if (
            visibilityStatus ===
            VisibilityStatus.HIDDEN
        ) {
            if (!canHidePost(post)) {
            throw new ConflictException(
                'Bài đăng không đáp ứng điều kiện tạm ẩn.',
            );
            }
        } else if (
            visibilityStatus ===
            VisibilityStatus.PUBLIC
        ) {
            if (!canShowPost(post)) {
            throw new ConflictException(
                'Bài đăng không đáp ứng điều kiện hiển thị lại.',
            );
            }
        } else {
            throw new BadRequestException(
            'Trạng thái hiển thị không hợp lệ.',
            );
        }

        // 4. Update visibility status
        post.visibilityStatus =
            visibilityStatus;

        const updatedPost = await manager
            .getRepository(Post)
            .save(post);

        // 5. Build response
        return this.mapPostStatusResult(
            updatedPost,
        );
        },
    );
    }

    // ==================================================
    // 24. Update post rental status
    // ==================================================

    async updateRentalStatus(
    ownerId: string,
    postId: string,
    rentalStatus: RentalStatus,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Verify account
        await this.validateOwner(
            manager,
            ownerId,
        );

        // 2. Find and lock owned post
        const post =
            await this.findOwnedPostForUpdate(
            manager,
            ownerId,
            postId,
            );

        // 3. Validate requested status
        if (
            rentalStatus !==
            RentalStatus.AVAILABLE &&
            rentalStatus !==
            RentalStatus.RENTED
        ) {
            throw new BadRequestException(
            'Tình trạng cho thuê không hợp lệ.',
            );
        }

        // 4. Validate transition
        if (
            !canChangeRentalStatus(
            post,
            rentalStatus,
            )
        ) {
            throw new ConflictException(
            'Bài đăng không đáp ứng điều kiện cập nhật tình trạng cho thuê.',
            );
        }

        // 5. Update rental status
        post.rentalStatus =
            rentalStatus;

        const updatedPost = await manager
            .getRepository(Post)
            .save(post);

        // 6. Build response
        return this.mapPostStatusResult(
            updatedPost,
        );
        },
    );
    }

    // ==================================================
    // 25. Soft delete post
    // ==================================================

    async deletePost(
    ownerId: string,
    postId: string,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Verify account
        await this.validateOwner(
            manager,
            ownerId,
        );

        // 2. Find and lock owned post
        const post =
            await this.findOwnedPostForUpdate(
            manager,
            ownerId,
            postId,
            );

        // 3. Validate delete condition
        if (!canDeletePost(post)) {
            throw new ConflictException(
            'Bài đăng không đáp ứng điều kiện xóa.',
            );
        }

        // 4. Soft delete
        post.isDeleted = true;
        post.deletedAt = new Date();

        const deletedPost = await manager
            .getRepository(Post)
            .save(post);

        // 5. Build response
        return this.mapPostStatusResult(
            deletedPost,
        );
        },
    );
    }

    // ==================================================
    // 26. Map post status result
    // ==================================================

    private mapPostStatusResult(
    post: Post,
    ) {
    return {
        id: post.id,

        ...snapshotPostState(post),

        contentVersion:
        post.contentVersion,

        restrictionVersion:
        post.restrictionVersion,

        deletedAt:
        post.deletedAt,

        updatedAt:
        post.updatedAt,
    };
    }

    // ==================================================
    // 27. Resubmit
    // ==================================================

    async resubmitPost(
    ownerId: string,
    postId: string,
    ) {
    return this.dataSource.transaction(
        async (manager) => {
        // 1. Kiểm tra tài khoản
        await this.validateOwner(
            manager,
            ownerId,
        );

        // 2. Kiểm tra quyền sở hữu và khóa bài đăng
        const post =
            await this.findOwnedPostForUpdate(
            manager,
            ownerId,
            postId,
            );

        // 3. Xác định điều kiện và loại kiểm duyệt
        const transition =
            resolvePostResubmitTransition(post);

        if (
            !transition ||
            !transition.submissionType
        ) {
            throw new ConflictException(
            'Bài đăng không đủ điều kiện gửi kiểm duyệt lại.',
            );
        }

        // 4. Kiểm tra dữ liệu hiện tại
        await this.validateResubmittableContent(
            manager,
            post,
        );

        // 5. Lưu trạng thái trước thao tác
        const previousState =
            snapshotPostState(post);

        // 6. Áp dụng trạng thái mới
        Object.assign(
            post,
            transition.nextState,
        );

        // Không tăng contentVersion
        // Không tăng restrictionVersion

        const savedPost =
            await manager
            .getRepository(Post)
            .save(post);

        // 7. Ghi nhận lần gửi và lịch sử
        await this.recordResubmission(
            manager,
            savedPost,
            ownerId,
            previousState,
            transition.submissionType,
        );

        // 8. Trả kết quả
        return {
            ...this.mapPostStatusResult(
            savedPost,
            ),
            moderationResubmitted: true,
            submissionType:
            transition.submissionType,
        };
        },
    );
    }

    // ==================================================
    // 28. Validate resubmit table content
    // ==================================================

    private async validateResubmittableContent(
        manager: EntityManager,
        post: Post,
        ): Promise<void> {
        // 1. Xác định địa chỉ hành chính
        const ward = await manager
            .getRepository(Ward)
            .findOneBy({
            id: post.wardId,
            });

        if (!ward) {
            throw new BadRequestException(
            'Địa chỉ bài đăng không còn hợp lệ.',
            );
        }

        // 2. Lấy danh sách tiện ích hiện tại
        const postAmenities = await manager
            .getRepository(PostAmenity)
            .findBy({
            postId: post.id,
            });

        // 3. Tái sử dụng DTO kiểm tra nội dung
        const contentDto = Object.assign(
            new PostContentDto(),
            {
            rentalTypeId: post.rentalTypeId,
            provinceId: ward.provinceId,
            wardId: post.wardId,

            title: post.title,
            description: post.description,
            addressDetail: post.addressDetail,

            area: post.area,
            rentPrice: post.rentPrice,
            deposit: post.deposit,

            electricityPrice:
                post.electricityPrice,
            waterPrice: post.waterPrice,
            otherCosts: post.otherCosts,

            contactName: post.contactName,
            contactPhone: post.contactPhone,
            zaloPhone: post.zaloPhone,

            amenityIds: postAmenities.map(
                (item) => item.amenityId,
            ),
            },
        );

        // 4. Kiểm tra tính hợp lệ của nội dung
        const errors = await validate(contentDto);

        if (errors.length > 0) {
            throw new BadRequestException(
            'Nội dung bài đăng không còn hợp lệ. Vui lòng chỉnh sửa trước khi gửi kiểm duyệt lại.',
            );
        }

        // 5. Kiểm tra danh mục tham chiếu
        await this.validateCatalogReferences(
            manager,
            contentDto,
        );

        // 6. Lấy danh sách ảnh hiện tại
        const images = await manager
            .getRepository(PostImage)
            .find({
            where: {
                postId: post.id,
            },
            order: {
                displayOrder: 'ASC',
            },
            });

        // 7. Kiểm tra số lượng ảnh
        this.fileStorageService.validateImageCount(
            images.length,
        );

        // 8. Kiểm tra ảnh đại diện
        const coverCount = images.filter(
            (image) => image.isCover,
        ).length;

        if (coverCount !== 1) {
            throw new BadRequestException(
            'Bài đăng phải có đúng một ảnh đại diện.',
            );
        }

        // 9. Kiểm tra các tệp ảnh hiện có
        for (const image of images) {
            try {
            const storedImage =
                await this.fileStorageService.readImage(
                image.filePath,
                );

            this.fileStorageService.validateImage({
                buffer: storedImage.buffer,
                mimetype: storedImage.contentType,
            });
            } catch (error) {
            if (error instanceof NotFoundException) {
                throw new BadRequestException(
                'Bài đăng có hình ảnh không tồn tại. Vui lòng chỉnh sửa trước khi gửi kiểm duyệt lại.',
                );
            }

            throw error;
            }
        }
        }




}