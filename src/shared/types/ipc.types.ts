export interface IpcResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
