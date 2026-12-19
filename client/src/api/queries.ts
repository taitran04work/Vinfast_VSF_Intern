import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { getCar, getCars, getRegistrations, postQuote, postRegistration } from './endpoints'
import type { CarType, QuoteRequest } from '@/types/api'

export const queryKeys = {
  cars: (type?: CarType) => ['cars', type ?? 'all'] as const,
  car: (slug: string) => ['car', slug] as const,
  quote: (req: QuoteRequest) => ['quote', req] as const,
  registrations: (page: number) => ['registrations', page] as const,
}

export function useCars(type?: CarType) {
  return useQuery({ queryKey: queryKeys.cars(type), queryFn: () => getCars(type), staleTime: 5 * 60_000 })
}

export function useCar(slug: string | undefined) {
  return useQuery({
    queryKey: queryKeys.car(slug ?? ''),
    queryFn: () => getCar(slug!),
    enabled: !!slug,
    staleTime: 5 * 60_000,
  })
}

/** Giá do server xác nhận: dùng để đối chiếu với giá tính tạm trên client */
export function useServerQuote(req: QuoteRequest | null) {
  return useQuery({
    queryKey: req ? queryKeys.quote(req) : ['quote', 'idle'],
    queryFn: () => postQuote(req!),
    enabled: !!req,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function useCreateRegistration() {
  return useMutation({ mutationFn: postRegistration })
}

export function useRegistrations(apiKey: string | null, page: number) {
  return useQuery({
    queryKey: queryKeys.registrations(page),
    queryFn: () => getRegistrations(apiKey!, page),
    enabled: !!apiKey,
    placeholderData: keepPreviousData,
    retry: false,
  })
}
