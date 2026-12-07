import 'reflect-metadata';

import { AccountRole } from '../enums';

import {
  Roles,
  ROLES_KEY,
} from './roles.decorator';

describe('Roles Decorator', () => {
  it('ROLE-DEC-TC-001: defines the metadata key', () => {
    expect(ROLES_KEY).toBe('roles');
  });

  it('ROLE-DEC-TC-002: stores USER role', () => {
    @Roles(AccountRole.USER)
    class TestController {}

    expect(
      Reflect.getMetadata(
        ROLES_KEY,
        TestController,
      ),
    ).toEqual([
      AccountRole.USER,
    ]);
  });

  it('ROLE-DEC-TC-003: stores ADMIN role', () => {
    @Roles(AccountRole.ADMIN)
    class TestController {}

    expect(
      Reflect.getMetadata(
        ROLES_KEY,
        TestController,
      ),
    ).toEqual([
      AccountRole.ADMIN,
    ]);
  });

  it('ROLE-DEC-TC-004: stores multiple roles', () => {
    @Roles(
      AccountRole.USER,
      AccountRole.ADMIN,
    )
    class TestController {}

    expect(
      Reflect.getMetadata(
        ROLES_KEY,
        TestController,
      ),
    ).toEqual([
      AccountRole.USER,
      AccountRole.ADMIN,
    ]);
  });

  it('ROLE-DEC-TC-005: stores metadata on a method', () => {
    class TestController {
      @Roles(AccountRole.ADMIN)
      testMethod() {}
    }

    expect(
      Reflect.getMetadata(
        ROLES_KEY,
        TestController.prototype.testMethod,
      ),
    ).toEqual([
      AccountRole.ADMIN,
    ]);
  });

  it('ROLE-DEC-TC-006: stores an empty role list', () => {
    @Roles()
    class TestController {}

    expect(
      Reflect.getMetadata(
        ROLES_KEY,
        TestController,
      ),
    ).toEqual([]);
  });
});