export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export type ResponseMeta = PaginationMeta | Record<string, unknown>;

export class ApiResponse<T = any> {
  public success: boolean;
  public message: string;
  public data?: T;
  public meta?: ResponseMeta;
  public timestamp: string;

  constructor(success: boolean, message: string, data?: T, meta?: ResponseMeta) {
    this.success = success;
    this.message = message;
    this.data = data;
    this.meta = meta;
    this.timestamp = new Date().toISOString();
  }

  static ok<T>(data: T, message = 'Success', meta?: ResponseMeta) {
    return new ApiResponse(true, message, data, meta);
  }

  static created<T>(data: T, message = 'Resource created successfully') {
    return new ApiResponse(true, message, data);
  }
}
