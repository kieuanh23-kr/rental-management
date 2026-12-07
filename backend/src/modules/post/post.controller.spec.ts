import 'reflect-metadata';

import {
  ConflictException,
  RequestMethod,
  UnauthorizedException,
} from '@nestjs/common';

import {
  PATH_METADATA,
  METHOD_METADATA,
  GUARDS_METADATA,
  HTTP_CODE_METADATA,
} from '@nestjs/common/constants';

import { PostController } from './post.controller';
import { PostService } from './post.service';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { AccountRole } from '../../common/enums';

describe('PostController', () => {
  let controller: PostController;

  const mockPostService = {
    createPost: jest.fn(),
    getMyPosts: jest.fn(),
    getMyPostDetail: jest.fn(),
    getMyPostModerationHistory: jest.fn(),
    updatePost: jest.fn(),
    updateVisibility: jest.fn(),
    updateRentalStatus: jest.fn(),
    deletePost: jest.fn(),
    resubmitPost: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    controller = new PostController(
      mockPostService as unknown as PostService,
    );
  });

  describe('controller configuration', () => {
    it('should be defined', () => {
      expect(controller).toBeDefined();
    });

    it('should use me/posts prefix', () => {
      expect(
        Reflect.getMetadata(
          PATH_METADATA,
          PostController,
        ),
      ).toBe('me/posts');
    });

    it('should use JwtAuthGuard', () => {
      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        PostController,
      );

      expect(guards).toContain(JwtAuthGuard);
    });

    it('should use RolesGuard', () => {
      const guards = Reflect.getMetadata(
        GUARDS_METADATA,
        PostController,
      );

      expect(guards).toContain(RolesGuard);
    });

    it('should require USER role', () => {
      const roles = Reflect.getMetadata(
        'roles',
        PostController,
      );

      expect(roles).toEqual([
        AccountRole.USER,
      ]);
    });
  });

  describe('route configuration', () => {
    const routes = [
      {
        name: 'create post',
        method: RequestMethod.POST,
        path: '/',
      },
      {
        name: 'list posts',
        method: RequestMethod.GET,
        path: '/',
      },
      {
        name: 'get post detail',
        method: RequestMethod.GET,
        path: ':id',
      },
      {
        name: 'update post',
        method: RequestMethod.PATCH,
        path: ':id',
      },
      {
        name: 'update visibility',
        method: RequestMethod.PATCH,
        path: ':id/visibility',
      },
      {
        name: 'update rental status',
        method: RequestMethod.PATCH,
        path: ':id/rental-status',
      },
      {
        name: 'delete post',
        method: RequestMethod.DELETE,
        path: ':id',
      },
      {
        name: 'resubmit post',
        method: RequestMethod.POST,
        path: ':id/resubmit',
      },
      {
        name: 'get moderation history',
        method: RequestMethod.GET,
        path: ':id/moderation-history',
      },
    ];

    it.each(routes)(
      'should configure $name route correctly',
      ({ method, path }) => {
        const prototype =
          PostController.prototype;

        const handlers =
          Object.getOwnPropertyNames(prototype)
            .filter(
              (name) => name !== 'constructor',
            )
            .map(
              (name) => prototype[name],
            )
            .filter(
              (value) =>
                typeof value === 'function',
            );

        const matchedHandler = handlers.find(
          (handler) => {
            const routePath =
              Reflect.getMetadata(
                PATH_METADATA,
                handler,
              );

            const routeMethod =
              Reflect.getMetadata(
                METHOD_METADATA,
                handler,
              );

            return (
              routePath === path &&
              routeMethod === method
            );
          },
        );

        expect(matchedHandler).toBeDefined();
      },
    );
  });

  describe('resubmitPost', () => {
    it('should return HTTP 200', () => {
      const statusCode = Reflect.getMetadata(
        HTTP_CODE_METADATA,
        controller.resubmitPost,
      );

      expect(statusCode).toBe(200);
    });

    it('should call service with correct owner and post IDs', async () => {
      const result = {
        id: '10',
        moderationStatus: 'PENDING',
        moderationResubmitted: true,
        submissionType: 'REJECTED_REVIEW',
      };

      mockPostService.resubmitPost.mockResolvedValue(
        result,
      );

      await expect(
        controller.resubmitPost(
          { accountId: '1' },
          { id: '10' },
        ),
      ).resolves.toEqual(result);

      expect(
        mockPostService.resubmitPost,
      ).toHaveBeenCalledWith('1', '10');
    });

    it('should support user id fallback', async () => {
      mockPostService.resubmitPost.mockResolvedValue(
        {},
      );

      await controller.resubmitPost(
        { id: '2' },
        { id: '10' },
      );

      expect(
        mockPostService.resubmitPost,
      ).toHaveBeenCalledWith('2', '10');
    });

    it('should prioritize accountId', async () => {
      mockPostService.resubmitPost.mockResolvedValue(
        {},
      );

      await controller.resubmitPost(
        {
          accountId: '1',
          id: '2',
        },
        { id: '10' },
      );

      expect(
        mockPostService.resubmitPost,
      ).toHaveBeenCalledWith('1', '10');
    });

    it('should reject a missing owner ID', async () => {
      await expect(
        controller.resubmitPost(
          {},
          { id: '10' },
        ),
      ).rejects.toBeInstanceOf(
        UnauthorizedException,
      );

      expect(
        mockPostService.resubmitPost,
      ).not.toHaveBeenCalled();
    });

    it('should propagate service errors', async () => {
      mockPostService.resubmitPost.mockRejectedValue(
        new ConflictException(
          'Invalid post state',
        ),
      );

      await expect(
        controller.resubmitPost(
          { accountId: '1' },
          { id: '10' },
        ),
      ).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });
});