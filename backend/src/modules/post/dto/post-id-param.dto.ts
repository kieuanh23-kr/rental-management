import {
  IsPositiveBigInt,
} from '../../../common/decorators/is-positive-bigint.decorator';

export class PostIdParamDto {
  @IsPositiveBigInt({
    message: 'Mã bài đăng không hợp lệ.',
  })
  id!: string;
}