export interface ApiResponse<T = unknown> {
  success: true;
  statusCode: number;
  message: string;
  data: T | null;
  timestamp: string;
}