export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export type IpcResponse<T = unknown> = ApiResponse<T>;
