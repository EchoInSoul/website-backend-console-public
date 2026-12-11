import { axiosInstance } from './axios-instance'
import type { AxiosRequestConfig } from 'axios'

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
