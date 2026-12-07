import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import * as bcrypt from 'bcrypt';

import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;
  let moduleRef: TestingModule;

  const testPassword = 'Rental@123';
  const testRounds = 4;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [
        PasswordService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest
              .fn()
              .mockReturnValue(testRounds),
          },
        },
      ],
    }).compile();

    service = moduleRef.get<PasswordService>(
      PasswordService,
    );
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('PWD-TC-001: initializes PasswordService', () => {
    expect(service).toBeDefined();
  });

  it('PWD-TC-002: hashes a valid password', async () => {
    const hash = await service.hash(testPassword);

    expect(hash).toHaveLength(60);
    expect(hash).not.toBe(testPassword);
    expect(hash).toMatch(/^\$2b\$/);
  });

  it('PWD-TC-003: generates different hashes for the same password', async () => {
    const firstHash = await service.hash(testPassword);
    const secondHash = await service.hash(testPassword);

    expect(firstHash).not.toBe(secondHash);
  });

  it('PWD-TC-004: uses the configured bcrypt rounds', async () => {
    const hash = await service.hash(testPassword);

    expect(bcrypt.getRounds(hash)).toBe(testRounds);
  });

  it('PWD-TC-005: accepts the correct password', async () => {
    const hash = await service.hash(testPassword);

    await expect(
      service.compare(testPassword, hash),
    ).resolves.toBe(true);
  });

  it('PWD-TC-006: rejects an incorrect password', async () => {
    const hash = await service.hash(testPassword);

    await expect(
      service.compare('Wrong@123', hash),
    ).resolves.toBe(false);
  });

  it('PWD-TC-007: rejects hashing an empty password', async () => {
    await expect(
      service.hash(''),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('PWD-TC-008: rejects passwords exceeding 72 bytes', async () => {
    const password = 'A'.repeat(73);

    await expect(
      service.hash(password),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('PWD-TC-009: accepts passwords of exactly 72 bytes', async () => {
    const password = 'A'.repeat(72);

    const hash = await service.hash(password);

    expect(hash).toHaveLength(60);

    await expect(
      service.compare(password, hash),
    ).resolves.toBe(true);
  });

  it('PWD-TC-010: rejects comparing an empty password', async () => {
    const hash = await service.hash(testPassword);

    await expect(
      service.compare('', hash),
    ).resolves.toBe(false);
  });

  it('PWD-TC-011: rejects comparing passwords exceeding 72 bytes', async () => {
    const password = 'A'.repeat(72);
    const hash = await service.hash(password);

    await expect(
      service.compare(password + 'B', hash),
    ).resolves.toBe(false);
  });

  it('PWD-TC-012: rejects an empty password hash', async () => {
    await expect(
      service.compare(testPassword, ''),
    ).resolves.toBe(false);
  });

  it('PWD-TC-013: rejects hashing non-string values', async () => {
    await expect(
      service.hash(
        12345678 as unknown as string,
      ),
    ).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('PWD-TC-014: rejects comparing non-string values', async () => {
    const hash = await service.hash(testPassword);

    await expect(
      service.compare(
        12345678 as unknown as string,
        hash,
      ),
    ).resolves.toBe(false);
  });

  it('PWD-TC-015: supports Unicode passwords', async () => {
    const password = 'ViệtNam@123';

    const hash = await service.hash(password);

    await expect(
      service.compare(password, hash),
    ).resolves.toBe(true);
  });

  it('PWD-TC-016: fails when bcrypt rounds configuration is missing', () => {
    const configService = {
      getOrThrow: jest.fn(() => {
        throw new Error(
          'Missing bcrypt configuration',
        );
      }),
    } as unknown as ConfigService;

    expect(
      () => new PasswordService(configService),
    ).toThrow('Missing bcrypt configuration');
  });

  it('PWD-TC-017: supports 12 bcrypt rounds', async () => {
    const configService = {
      getOrThrow: jest.fn().mockReturnValue(12),
    } as unknown as ConfigService;

    const passwordService =
      new PasswordService(configService);

    const hash = await passwordService.hash(
      testPassword,
    );

    expect(bcrypt.getRounds(hash)).toBe(12);
  });
});