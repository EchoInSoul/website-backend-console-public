import { axiosInstance } from './axios-instance'
import type { AxiosError, AxiosRequestConfig } from 'axios'

export type ErrorType<T = unknown> = AxiosError<T>

export const customInstance = async <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const response = await axiosInstance.request<T>({
    ...config,
    ...options,
  })

  return response.data
}

export default customInstance
