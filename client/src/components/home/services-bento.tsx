import { motion } from 'framer-motion'
import { SectionHeading } from '@/components/common/section-heading'
import { SERVICES, type Service } from '@/data/home'
import { fadeUp, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function ServicesBento() {
  const [charging, showroom, ...rest] = SERVICES
  return (
    <section id="dich-vu" className="container-page scroll-mt-24 py-28 md:py-36">
      <SectionHeading
        eyebrow="Dịch vụ & tiện ích"
        title="Đồng hành trên mọi hành trình"
        description="Hệ sinh thái trạm sạc, xưởng dịch vụ và ứng dụng thông minh giúp việc sở hữu xe điện trở nên nhẹ nhàng."
        className="mb-14"
      />
      <motion.div
        className="grid auto-rows-[minmax(220px,auto)] gap-5 md:grid-cols-2 lg:grid-cols-4"
        variants={stagger(0.08)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
      >
        <ImageCard service={charging!} className="md:row-span-2 lg:col-span-2 lg:row-span-3" tall />
        <ImageCard service={showroom!} className="lg:col-span-2" />
        {rest.map((s) => (
          <IconCard key={s.id} service={s} />
        ))}
      </motion.div>
    </section>
  )
}

function ImageCard({ service, className, tall }: { service: Service; className?: string; tall?: boolean }) {
  const Icon = service.icon
  return (
    <motion.article
      variants={fadeUp}
      className={cn(
        'group bg-ink relative isolate overflow-hidden rounded-3xl text-white',
        tall ? 'min-h-[460px]' : 'min-h-[280px]',
        className,
      )}
    >
      <img
        src={service.image}
        alt={service.alt}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-[1.6s] ease-(--ease-out-expo) group-hover:scale-105"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
      <div className="flex h-full flex-col justify-end p-7 sm:p-9">
        <span className="mb-5 grid size-12 place-items-center rounded-2xl bg-white/15 backdrop-blur-md">
          <Icon className="size-6" aria-hidden />
        </span>
        <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{service.title}</h3>
        <p className="mt-3 max-w-md text-white/75">{service.body}</p>
      </div>
    </motion.article>
  )
}

function IconCard({ service }: { service: Service }) {
  const Icon = service.icon
  return (
    <motion.article
      variants={fadeUp}
      className="group bg-mist hover:shadow-lift dark:bg-ink-card dark:hover:bg-ink-card flex flex-col justify-between rounded-3xl p-7 transition-[transform,box-shadow,background-color] duration-500 ease-(--ease-out-expo) hover:-translate-y-1 hover:bg-white"
    >
      <span className="text-brand shadow-soft group-hover:bg-brand grid size-12 place-items-center rounded-2xl bg-white transition-colors duration-500 group-hover:text-white dark:bg-white/5">
        <Icon className="size-6" aria-hidden />
      </span>
      <div className="mt-10">
        <h3 className="text-xl font-semibold tracking-tight">{service.title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
          {service.body}
        </p>
      </div>
    </motion.article>
  )
}
