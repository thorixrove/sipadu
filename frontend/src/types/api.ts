// Bentuk respons standar dari backend.
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  statusCode: number;
  message: string | string[];
}