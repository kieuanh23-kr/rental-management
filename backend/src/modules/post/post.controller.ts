import { Controller } from '@nestjs/common';

import { PostService } from './post.service';

@Controller('me/posts')
export class PostController {
  constructor(
    private readonly postService: PostService,
  ) {}
}