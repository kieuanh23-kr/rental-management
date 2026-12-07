export interface ErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  data: null;
  timestamp: string;
  errorCode: string;
  errors: string[];
}