import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import 'reflect-metadata';

import {
  CreatePostDto,
  UpdatePostDto,
  PostQueryDto,
  PostIdParamDto,
  UpdateVisibilityDto,
  UpdateRentalStatusDto,
} from './index';

import {
  isPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

describe('Post DTO Validation', () => {
  const validPost = {
    title: 'Cho thuê phòng trọ tại Hà Nội',
    rentalTypeId: '1',

    description:
      'Phòng trọ đầy đủ tiện nghi, sạch sẽ, thuận tiện đi lại.',

    provinceId: '1',
    wardId: '1',
    addressDetail: 'Số 20, đường Nguyễn Trãi',

    area: '25.50',
    amenityIds: ['1', '2'],

    rentPrice: '3000000',
    deposit: '3000000',
    electricityPrice: '3500',
    waterPrice: '20000',
    otherCosts: 'Internet miễn phí',

    contactName: 'Nguyễn Văn A',
    contactPhone: '0912345678',
    zaloPhone: '0912345678',

    coverIndex: 0,
  };

  const validationOptions = {
    whitelist: true,
    forbidNonWhitelisted: true,
  };

  // ====================================================
  // 1. CreatePostDto
  // ====================================================

  describe('CreatePostDto', () => {
    it('should accept valid post data', async () => {
      const dto = plainToInstance(
        CreatePostDto,
        validPost,
      );

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    it('should parse multipart fields', async () => {
      const dto = plainToInstance(
        CreatePostDto,
        {
          ...validPost,
          amenityIds: '["1","2"]',
          coverIndex: '1',
        },
      );

      expect(dto.amenityIds).toEqual(['1', '2']);
      expect(dto.coverIndex).toBe(1);

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    it('should allow absent optional fields', async () => {
      const dto = plainToInstance(
        CreatePostDto,
        {
          ...validPost,
          amenityIds: undefined,
          deposit: null,
          electricityPrice: null,
          waterPrice: null,
          otherCosts: null,
          contactName: null,
          zaloPhone: null,
        },
      );

      // Khi không chọn tiện ích, gửi mảng rỗng
      dto.amenityIds = [];

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    it('should normalize empty optional fields', async () => {
      const dto = plainToInstance(
        CreatePostDto,
        {
          ...validPost,
          zaloPhone: '',
          deposit: '',
        },
      );

      expect(dto.zaloPhone).toBeNull();
      expect(dto.deposit).toBeNull();

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    const invalidCases = [
      { field: 'title', value: 'Short' },
      { field: 'title', value: 'a'.repeat(151) },
      { field: 'title', value: '   ' },
      { field: 'description', value: 'Short' },
      {
        field: 'description',
        value: 'a'.repeat(5001),
      },
      { field: 'rentalTypeId', value: '0' },
      { field: 'provinceId', value: 'abc' },
      { field: 'wardId', value: '-1' },
      { field: 'addressDetail', value: '' },
      {
        field: 'addressDetail',
        value: 'a'.repeat(256),
      },
      { field: 'area', value: '0.99' },
      { field: 'area', value: '10000.01' },
      { field: 'area', value: '25.123' },
      { field: 'rentPrice', value: '0' },
      { field: 'rentPrice', value: '1000000001' },
      { field: 'deposit', value: '-1' },
      { field: 'deposit', value: '1000000001' },
      { field: 'electricityPrice', value: '-1' },
      { field: 'waterPrice', value: '-1' },
      {
        field: 'otherCosts',
        value: 'a'.repeat(501),
      },
      {
        field: 'contactName',
        value: 'a'.repeat(101),
      },
      { field: 'contactPhone', value: '1234567890' },
      { field: 'contactPhone', value: '' },
      { field: 'zaloPhone', value: '12345' },
      { field: 'amenityIds', value: ['1', '1'] },
      { field: 'amenityIds', value: ['abc'] },
      { field: 'amenityIds', value: 'invalid-json' },
      { field: 'coverIndex', value: -1 },
      { field: 'coverIndex', value: 10 },
      { field: 'coverIndex', value: 1.5 },
    ];

    it.each(invalidCases)(
      'should reject invalid $field',
      async ({ field, value }) => {
        const dto = plainToInstance(
          CreatePostDto,
          {
            ...validPost,
            [field]: value,
          },
        );

        const errors = await validate(
          dto,
          validationOptions,
        );

        expect(
          errors.some(
            (error) => error.property === field,
          ),
        ).toBe(true);
      },
    );

    it.each([
      'ownerId',
      'moderationStatus',
      'restrictionStatus',
      'visibilityStatus',
      'isDeleted',
      'contentVersion',
    ])(
      'should reject unauthorized field %s',
      async (field) => {
        const dto = plainToInstance(
          CreatePostDto,
          {
            ...validPost,
            [field]: 'invalid',
          },
        );

        const errors = await validate(
          dto,
          validationOptions,
        );

        expect(
          errors.some(
            (error) => error.property === field,
          ),
        ).toBe(true);
      },
    );
  });

  // ====================================================
  // 2. UpdatePostDto
  // ====================================================

  describe('UpdatePostDto', () => {
    const validUpdate = {
      ...validPost,
      contentVersion: '1',
      imageRefs: [
        'existing:15',
        'new:0',
      ],
    };

    it('should accept valid update data', async () => {
      const dto = plainToInstance(
        UpdatePostDto,
        validUpdate,
      );

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    it('should parse image references from multipart data', async () => {
      const dto = plainToInstance(
        UpdatePostDto,
        {
          ...validUpdate,
          imageRefs:
            '["existing:15","new:0"]',
        },
      );

      expect(dto.imageRefs).toEqual([
        'existing:15',
        'new:0',
      ]);

      expect(
        await validate(dto, validationOptions),
      ).toHaveLength(0);
    });

    it.each([
      [],
      ['existing:0'],
      ['new:10'],
      ['invalid'],
      ['existing:15', 'existing:15'],
      Array.from(
        { length: 11 },
        (_, index) => `existing:${index + 1}`,
      ),
    ].map((imageRefs) => ({ imageRefs })))(
      'should reject invalid image references: %j',
      async ({ imageRefs }) => {
        const dto = plainToInstance(
          UpdatePostDto,
          {
            ...validUpdate,
            imageRefs,
          },
        );

        const errors = await validate(
          dto,
          validationOptions,
        );

        expect(
          errors.some(
            (error) =>
              error.property === 'imageRefs',
          ),
        ).toBe(true);
      },
    );

    it('should require content version', async () => {
      const dto = plainToInstance(
        UpdatePostDto,
        {
          ...validUpdate,
          contentVersion: undefined,
        },
      );

      const errors = await validate(dto);

      expect(
        errors.some(
          (error) =>
            error.property === 'contentVersion',
        ),
      ).toBe(true);
    });
  });

  // ====================================================
  // 3. PostQueryDto
  // ====================================================

  describe('PostQueryDto', () => {
    it('should provide default pagination', async () => {
      const dto = plainToInstance(
        PostQueryDto,
        {},
      );

      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(10);

      expect(await validate(dto)).toHaveLength(0);
    });

    it('should accept valid query parameters', async () => {
      const dto = plainToInstance(
        PostQueryDto,
        {
          keyword: 'Hà Nội',
          rentalTypeId: '1',
          moderationStatus: 'PENDING',
          visibilityStatus: 'PUBLIC',
          restrictionStatus: 'UNRESTRICTED',
          rentalStatus: 'AVAILABLE',
          page: '2',
          limit: '20',
        },
      );

      expect(dto.page).toBe(2);
      expect(dto.limit).toBe(20);

      expect(await validate(dto)).toHaveLength(0);
    });

    it.each([
      { page: '0' },
      { page: 'abc' },
      { limit: '101' },
      { limit: '0' },
      { moderationStatus: 'INVALID' },
      { visibilityStatus: 'INVALID' },
      { restrictionStatus: 'INVALID' },
      { rentalStatus: 'INVALID' },
      { rentalTypeId: 'abc' },
    ])(
      'should reject invalid query %j',
      async (query) => {
        const dto = plainToInstance(
          PostQueryDto,
          query,
        );

        expect(
          (await validate(dto)).length,
        ).toBeGreaterThan(0);
      },
    );
  });

  // ====================================================
  // 4. PostIdParamDto
  // ====================================================

  describe('PostIdParamDto', () => {
    it('should accept a valid post id', async () => {
      const dto = plainToInstance(
        PostIdParamDto,
        { id: '1' },
      );

      expect(await validate(dto)).toHaveLength(0);
    });

    it.each([
      '0',
      '-1',
      'abc',
      '1.5',
      '01',
      '9223372036854775808',
    ])(
      'should reject invalid post id %s',
      async (id) => {
        const dto = plainToInstance(
          PostIdParamDto,
          { id },
        );

        expect(
          (await validate(dto)).length,
        ).toBeGreaterThan(0);
      },
    );
  });

  // ====================================================
  // 5. UpdateVisibilityDto
  // ====================================================

  describe('UpdateVisibilityDto', () => {
    it.each(['PUBLIC', 'HIDDEN'])(
      'should accept %s',
      async (visibilityStatus) => {
        const dto = plainToInstance(
          UpdateVisibilityDto,
          { visibilityStatus },
        );

        expect(
          await validate(dto),
        ).toHaveLength(0);
      },
    );

    it('should reject invalid visibility', async () => {
      const dto = plainToInstance(
        UpdateVisibilityDto,
        {
          visibilityStatus: 'APPROVED',
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });

  // ====================================================
  // 6. UpdateRentalStatusDto
  // ====================================================

  describe('UpdateRentalStatusDto', () => {
    it.each(['AVAILABLE', 'RENTED'])(
      'should accept %s',
      async (rentalStatus) => {
        const dto = plainToInstance(
          UpdateRentalStatusDto,
          { rentalStatus },
        );

        expect(
          await validate(dto),
        ).toHaveLength(0);
      },
    );

    it('should reject invalid rental status', async () => {
      const dto = plainToInstance(
        UpdateRentalStatusDto,
        {
          rentalStatus: 'INVALID',
        },
      );

      expect(
        (await validate(dto)).length,
      ).toBeGreaterThan(0);
    });
  });

  // ====================================================
  // 7. Positive BIGINT validator
  // ====================================================

  describe('isPositiveBigInt', () => {
    it.each([
      '1',
      '100',
      '9223372036854775807',
    ])(
      'should accept %s',
      (value) => {
        expect(
          isPositiveBigInt(value),
        ).toBe(true);
      },
    );

    it.each([
      null,
      undefined,
      1,
      '',
      '0',
      '-1',
      'abc',
      '1.5',
      '01',
      '9223372036854775808',
    ])(
      'should reject %s',
      (value) => {
        expect(
          isPositiveBigInt(value),
        ).toBe(false);
      },
    );
  });
});