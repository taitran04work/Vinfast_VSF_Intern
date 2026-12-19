/** Dữ liệu minh hoạ cho trang Showroom: thay bằng dữ liệu thật/API khi có */
export interface Showroom {
  id: string
  name: string
  province: string
  address: string
  hours: string
  phone: string
  services: ('Bán hàng' | 'Dịch vụ' | 'Sạc nhanh')[]
}

export const SHOWROOMS: Showroom[] = [
  {
    id: 'hn-1',
    name: 'VinFast Long Biên',
    province: 'Hà Nội',
    address: 'Khu đô thị Vinhomes Riverside, Long Biên',
    hours: '8:00 – 20:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ', 'Sạc nhanh'],
  },
  {
    id: 'hn-2',
    name: 'VinFast Times City',
    province: 'Hà Nội',
    address: 'Trung tâm thương mại Times City, Hai Bà Trưng',
    hours: '9:00 – 22:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Sạc nhanh'],
  },
  {
    id: 'hcm-1',
    name: 'VinFast Thảo Điền',
    province: 'TP. Hồ Chí Minh',
    address: 'Đường Xa lộ Hà Nội, phường Thảo Điền',
    hours: '8:00 – 20:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ', 'Sạc nhanh'],
  },
  {
    id: 'hcm-2',
    name: 'VinFast Landmark 81',
    province: 'TP. Hồ Chí Minh',
    address: 'Vincom Center Landmark 81, Bình Thạnh',
    hours: '9:30 – 22:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng'],
  },
  {
    id: 'hp-1',
    name: 'VinFast Hải Phòng',
    province: 'Hải Phòng',
    address: 'Khu đô thị Vinhomes Imperia, Hồng Bàng',
    hours: '8:00 – 19:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ'],
  },
  {
    id: 'dn-1',
    name: 'VinFast Đà Nẵng',
    province: 'Đà Nẵng',
    address: 'Đường Ngô Quyền, Sơn Trà',
    hours: '8:00 – 19:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ', 'Sạc nhanh'],
  },
  {
    id: 'nb-1',
    name: 'VinFast Nam Định',
    province: 'Ninh Bình',
    address: 'Đại lộ Thiên Trường, phường Nam Định',
    hours: '8:00 – 18:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ'],
  },
  {
    id: 'ct-1',
    name: 'VinFast Cần Thơ',
    province: 'Cần Thơ',
    address: 'Đường 30/4, Ninh Kiều',
    hours: '8:00 – 19:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Dịch vụ', 'Sạc nhanh'],
  },
  {
    id: 'kh-1',
    name: 'VinFast Nha Trang',
    province: 'Khánh Hòa',
    address: 'Đường Trần Phú, Nha Trang',
    hours: '8:00 – 19:00',
    phone: '1900 23 23 89',
    services: ['Bán hàng', 'Sạc nhanh'],
  },
]
