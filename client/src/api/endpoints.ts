import { http } from './http'
import type {
  CarDetail,
  CarSummary,
  CarType,
  CreateRegistrationRequest,
  PagedResult,
  Quote,
  QuoteRequest,
  RegistrationListItem,
  RegistrationResult,
} from '@/types/api'

export async function getCars(type?: CarType): Promise<CarSummary[]> {
  const { data } = await http.get<CarSummary[]>('/api/cars', { params: type ? { type } : undefined })
  return data
}

export async function getCar(slug: string): Promise<CarDetail> {
  const { data } = await http.get<CarDetail>(`/api/cars/${encodeURIComponent(slug)}`)
  return data
}

export async function postQuote(body: QuoteRequest): Promise<Quote> {
  const { data } = await http.post<Quote>('/api/quotes', body)
  return data
}

export async function postRegistration(body: CreateRegistrationRequest): Promise<RegistrationResult> {
  const { data } = await http.post<RegistrationResult>('/api/registrations', body)
  return data
}

export async function getRegistrations(apiKey: string, page: number, pageSize = 20) {
  const { data } = await http.get<PagedResult<RegistrationListItem>>('/api/registrations', {
    params: { page, pageSize },
    headers: { 'X-Api-Key': apiKey },
  })
  return data
}
