import {
  BatteryCharging,
  Headset,
  ShieldCheck,
  Smartphone,
  Store,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

export interface HeroSlide {
  id: string
  eyebrow: string
  title: string
  subtitle: string
  image: string
  alt: string
  to: string
  objectPosition?: string
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'vf8',
    eyebrow: 'VinFast VF 8',
    title: 'Sang trọng.\nDẫn đầu công nghệ.',
    subtitle: 'SUV hạng D, công suất 300 kW, quãng đường tới 471 km mỗi lần sạc.',
    image: '/images/home/slide-vf8.webp',
    alt: 'VinFast VF 8 màu đen đỗ ngoài trời',
    to: '/xe/vf-8',
    objectPosition: '60% 55%',
  },
  {
    id: 'vf7',
    eyebrow: 'VinFast VF 7',
    title: 'Thiết kế vũ trụ.\nCảm hứng thể thao.',
    subtitle: 'Đường nét khí động học, tăng tốc 0–100 km/h trong 5,8 giây.',
    image: '/images/home/slide-vf7.webp',
    alt: 'VinFast VF 7 màu xanh lục tại triển lãm',
    to: '/xe/vf-7',
    objectPosition: '50% 50%',
  },
  {
    id: 'vf3',
    eyebrow: 'VinFast VF 3',
    title: 'Nhỏ gọn.\nCá tính rất riêng.',
    subtitle: 'Mini eSUV cho phố thị, giá chỉ từ 240 triệu đồng.',
    image: '/images/home/slide-vf3.webp',
    alt: 'VinFast VF 3 màu đỏ trên phố Hà Nội',
    to: '/xe/vf-3',
    objectPosition: '55% 60%',
  },
]

export interface StoryPanel {
  id: string
  index: string
  title: string
  body: string
  image: string
  alt: string
}

export const STORY_PANELS: StoryPanel[] = [
  {
    id: 'design',
    index: '01',
    title: 'Ngôn ngữ thiết kế chữ V',
    body: 'Dải đèn LED hình cánh chim chữ V trải ngang đầu xe là dấu ấn nhận diện, kết nối mọi mẫu xe VinFast.',
    image: '/images/cars/vf-9/detail-light.webp',
    alt: 'Dải đèn LED chữ V trên VinFast VF 9',
  },
  {
    id: 'cabin',
    index: '02',
    title: 'Khoang lái tối giản, thông minh',
    body: 'Màn hình cảm ứng trung tâm điều khiển gần như mọi tính năng, trợ lý giọng nói tiếng Việt, cập nhật phần mềm từ xa.',
    image: '/images/cars/vf-8/interior.webp',
    alt: 'Khoang lái VinFast VF 8',
  },
  {
    id: 'drive',
    index: '03',
    title: 'Vận hành êm ái, mạnh mẽ',
    body: 'Mô-tơ điện cho mô-men xoắn tức thì, trọng tâm thấp nhờ khối pin đặt sàn: chắc chắn ở mọi tốc độ.',
    image: '/images/cars/vf-7/detail-wheel.webp',
    alt: 'Bánh xe VinFast VF 7',
  },
  {
    id: 'connected',
    index: '04',
    title: 'Kết nối mọi hành trình',
    body: 'Ứng dụng VinFast giúp tìm trạm sạc, điều khiển điều hoà, theo dõi pin và đặt lịch bảo dưỡng ngay trên điện thoại.',
    image: '/images/cars/vf-6/detail-light.webp',
    alt: 'Màn hình giải trí VinFast VF 6',
  },
]

export interface Stat {
  value: number
  suffix: string
  label: string
}

export const STATS: Stat[] = [
  { value: 150000, suffix: '+', label: 'cổng sạc trên toàn quốc' },
  { value: 34, suffix: '', label: 'tỉnh thành có showroom & xưởng dịch vụ' },
  { value: 10, suffix: ' năm', label: 'bảo hành pin cho xe cá nhân' },
  { value: 24, suffix: '/7', label: 'hỗ trợ cứu hộ lưu động' },
]

export interface Service {
  id: string
  title: string
  body: string
  icon: LucideIcon
  image?: string
  alt?: string
}

export const SERVICES: Service[] = [
  {
    id: 'charging',
    title: 'Trạm sạc V-Green',
    body: 'Mạng lưới trạm sạc nhanh phủ khắp các tỉnh thành và cao tốc, tìm trạm và thanh toán ngay trên ứng dụng.',
    icon: BatteryCharging,
    image: '/images/home/charging-station.webp',
    alt: 'Trụ sạc VinFast trước toà nhà',
  },
  {
    id: 'showroom',
    title: 'Showroom & xưởng dịch vụ 3S',
    body: 'Trải nghiệm xe, lái thử và bảo dưỡng tại hệ thống đại lý trên toàn quốc.',
    icon: Store,
    image: '/images/home/showroom.webp',
    alt: 'Đại lý ô tô VinFast tại Nam Định',
  },
  {
    id: 'warranty',
    title: 'Bảo hành đến 10 năm',
    body: 'Chính sách bảo hành pin và xe hàng đầu thị trường, an tâm trên mọi chặng đường.',
    icon: ShieldCheck,
  },
  {
    id: 'rescue',
    title: 'Cứu hộ 24/7',
    body: 'Đội ngũ kỹ thuật lưu động sẵn sàng hỗ trợ sạc pin và sửa chữa tận nơi.',
    icon: Wrench,
  },
  {
    id: 'app',
    title: 'Ứng dụng VinFast',
    body: 'Điều khiển xe từ xa, theo dõi hành trình, nhận cập nhật phần mềm OTA.',
    icon: Smartphone,
  },
  {
    id: 'care',
    title: 'Chăm sóc khách hàng',
    body: 'Hotline 1900 23 23 89 hỗ trợ tư vấn mua xe, thuê pin và dịch vụ sau bán hàng.',
    icon: Headset,
  },
]
