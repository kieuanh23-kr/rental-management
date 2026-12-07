export const ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  HTTP_ERROR: 'HTTP_ERROR',
} as const;

export const ERROR_MESSAGES = {
  BAD_REQUEST: 'Yêu cầu không hợp lệ.',
  VALIDATION_ERROR: 'Dữ liệu đầu vào không hợp lệ.',
  UNAUTHORIZED: 'Bạn chưa đăng nhập hoặc phiên đăng nhập không hợp lệ.',
  FORBIDDEN: 'Bạn không có quyền thực hiện yêu cầu này.',
  NOT_FOUND: 'Không tìm thấy tài nguyên.',
  CONFLICT: 'Dữ liệu hoặc trạng thái nghiệp vụ bị xung đột.',
  PAYLOAD_TOO_LARGE: 'Dữ liệu tải lên vượt quá giới hạn cho phép.',
  UNSUPPORTED_MEDIA_TYPE: 'Định dạng dữ liệu không được hỗ trợ.',
  TOO_MANY_REQUESTS: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.',
  INTERNAL_SERVER_ERROR: 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
  SERVICE_UNAVAILABLE: 'Dịch vụ tạm thời không khả dụng.',
  HTTP_ERROR: 'Không thể xử lý yêu cầu.',
} as const;