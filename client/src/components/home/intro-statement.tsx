import { RevealWords } from '@/components/common/reveal'
import { Reveal } from '@/components/common/reveal'

export function IntroStatement() {
  return (
    <section className="container-page py-28 md:py-40">
      <Reveal>
        <p className="text-brand mb-8 text-sm font-semibold tracking-[0.18em] uppercase">
          Vì một tương lai xanh
        </p>
      </Reveal>
      <h2 className="text-display max-w-6xl text-[2rem] leading-[1.12] sm:text-5xl lg:text-[4rem]">
        <RevealWords text="Mỗi chiếc VinFast là một lời cam kết cho bầu trời trong hơn," />{' '}
        <span className="text-neutral-400 dark:text-neutral-600">
          <RevealWords text="những con phố yên tĩnh hơn và những hành trình thông minh hơn." />
        </span>
      </h2>
    </section>
  )
}
