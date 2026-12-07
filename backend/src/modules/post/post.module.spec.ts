import 'reflect-metadata';

import {
  MODULE_METADATA,
} from '@nestjs/common/constants';

import { PostModule } from './post.module';
import { PostController } from './post.controller';
import { PostService } from './post.service';

import { AuthModule } from '../auth/auth.module';
import { ImageModule } from '../image/image.module';

describe('PostModule', () => {
  it('should be defined', () => {
    expect(PostModule).toBeDefined();
  });

  it('should register PostController', () => {
    const controllers = Reflect.getMetadata(
      MODULE_METADATA.CONTROLLERS,
      PostModule,
    );

    expect(controllers).toContain(
      PostController,
    );
  });

  it('should register PostService', () => {
    const providers = Reflect.getMetadata(
      MODULE_METADATA.PROVIDERS,
      PostModule,
    );

    expect(providers).toContain(
      PostService,
    );
  });

  it('should import AuthModule', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      PostModule,
    );

    expect(imports).toContain(
      AuthModule,
    );
  });

  it('should import ImageModule', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      PostModule,
    );

    expect(imports).toContain(
      ImageModule,
    );
  });

  it('should register TypeOrmModule', () => {
    const imports = Reflect.getMetadata(
      MODULE_METADATA.IMPORTS,
      PostModule,
    );

    const hasTypeOrmModule = imports.some(
      (item: any) =>
        item?.module?.name ===
        'TypeOrmModule',
    );

    expect(hasTypeOrmModule).toBe(true);
  });

  it('should export PostService', () => {
    const exports = Reflect.getMetadata(
      MODULE_METADATA.EXPORTS,
      PostModule,
    );

    expect(exports).toContain(
      PostService,
    );
  });
});