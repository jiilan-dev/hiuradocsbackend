import type { Context } from "hono";

// ============ Types ============

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginationInput {
  page?: number;
  limit?: number;
  totalItems: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: PaginationMeta;
  errors?: Record<string, string[]>;
}

// HTTP Status codes
export const HttpStatus = {
  // 2xx Success
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204,
  
  // 4xx Client errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  
  // 5xx Server errors
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatusCode = (typeof HttpStatus)[keyof typeof HttpStatus];

// ============ Pagination Helper ============

export function createPaginationMeta(input: PaginationInput): PaginationMeta {
  const page = Math.max(1, input.page || 1);
  const limit = Math.max(1, Math.min(100, input.limit || 10));
  const totalItems = input.totalItems;
  const totalPages = Math.ceil(totalItems / limit);

  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function getPaginationParams(c: Context): { page: number; limit: number; offset: number } {
  const page = Math.max(1, parseInt(c.req.query("page") || "1"));
  const limit = Math.max(1, Math.min(100, parseInt(c.req.query("limit") || "10")));
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

// ============ Response Builders ============

/**
 * Success response tanpa data
 */
export function successResponse(message: string = "Success"): ApiResponse {
  return {
    success: true,
    message,
  };
}

/**
 * Success response dengan data
 */
export function dataResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    ...(message && { message }),
    data,
  };
}

/**
 * Success response dengan data dan pagination
 */
export function paginatedResponse<T>(
  data: T[],
  pagination: PaginationInput,
  message?: string
): ApiResponse<T[]> {
  return {
    success: true,
    ...(message && { message }),
    data,
    meta: createPaginationMeta(pagination),
  };
}

/**
 * Error response
 */
export function errorResponse(
  message: string,
  errors?: Record<string, string[]>
): ApiResponse {
  return {
    success: false,
    message,
    ...(errors && { errors }),
  };
}

// ============ Hono Response Helpers ============

/**
 * Send success response
 */
export function ok<T>(c: Context, data?: T, message?: string) {
  if (data === undefined) {
    return c.json(successResponse(message), HttpStatus.OK);
  }
  return c.json(dataResponse(data, message), HttpStatus.OK);
}

/**
 * Send created response
 */
export function created<T>(c: Context, data: T, message: string = "Created successfully") {
  return c.json(dataResponse(data, message), HttpStatus.CREATED);
}

/**
 * Send paginated response
 */
export function paginated<T>(
  c: Context,
  data: T[],
  totalItems: number,
  message?: string
) {
  const { page, limit } = getPaginationParams(c);
  return c.json(
    paginatedResponse(data, { page, limit, totalItems }, message),
    HttpStatus.OK
  );
}

/**
 * Send no content response
 */
export function noContent(c: Context) {
  return c.body(null, HttpStatus.NO_CONTENT);
}

/**
 * Send bad request error
 */
export function badRequest(c: Context, message: string = "Bad request", errors?: Record<string, string[]>) {
  return c.json(errorResponse(message, errors), HttpStatus.BAD_REQUEST);
}

/**
 * Send unauthorized error
 */
export function unauthorized(c: Context, message: string = "Unauthorized") {
  return c.json(errorResponse(message), HttpStatus.UNAUTHORIZED);
}

/**
 * Send forbidden error
 */
export function forbidden(c: Context, message: string = "Forbidden") {
  return c.json(errorResponse(message), HttpStatus.FORBIDDEN);
}

/**
 * Send not found error
 */
export function notFound(c: Context, message: string = "Resource not found") {
  return c.json(errorResponse(message), HttpStatus.NOT_FOUND);
}

/**
 * Send conflict error
 */
export function conflict(c: Context, message: string = "Resource already exists") {
  return c.json(errorResponse(message), HttpStatus.CONFLICT);
}

/**
 * Send validation error
 */
export function validationError(c: Context, errors: Record<string, string[]>, message: string = "Validation failed") {
  return c.json(errorResponse(message, errors), HttpStatus.UNPROCESSABLE_ENTITY);
}

/**
 * Send too many requests error
 */
export function tooManyRequests(c: Context, message: string = "Too many requests") {
  return c.json(errorResponse(message), HttpStatus.TOO_MANY_REQUESTS);
}

/**
 * Send internal server error
 /**
 * Send internal server error
 */
export function internalError(c: Context, message: string = "Internal server error") {
  return c.json(errorResponse(message), HttpStatus.INTERNAL_SERVER_ERROR);
}

/**
 * Send custom response with status code
 */
export function sendResponse<T>(
  c: Context,
  status: HttpStatusCode,
  response: ApiResponse<T>
) {
  return c.json(response, status as any);
}
