import { useTranslation } from 'react-i18next'

import { Button } from '../ui/Button'
import { Card, IconTile } from '../ui/Card'
import { IconFileCode } from '../ui/icons'
import { Reveal } from '../ui/Reveal'
import { Section } from '../ui/Section'

const DETAIL_KEYS = ['course', 'advisor', 'year', 'status'] as const

/**
 * Secao 03 — a pesquisa que deu origem a ferramenta.
 *
 * Fica no meio da pagina, logo depois do fluxo, porque e a origem da ideia e
 * nao um apendice. A coluna de leitura conta o metodo e os limites, a questao de
 * pesquisa ganha destaque tipografico (citacao com filete de accent) e o card
 * funciona como ficha catalografica do artigo.
 *
 * Sem numeros de resultado: eles ficam no artigo, que so e publicado depois da
 * avaliacao. O botao desabilitado mostra o estado real em vez de um link vazio.
 */
export function Research() {
  const { t } = useTranslation()

  return (
    <Section id="research" number="03" eyebrow={t('research.eyebrow')} title={t('research.title')}>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-7">
          <div className="max-w-[65ch]">
            <p className="text-base leading-relaxed text-pretty text-ink-600">
              {t('research.body1')}
            </p>

            <figure className="my-9 border-l-2 border-brand-600 pl-5 sm:pl-7">
              <figcaption className="mono-label text-brand-700">
                {t('research.questionLabel')}
              </figcaption>
              <blockquote className="mt-3 font-display text-xl leading-snug font-semibold text-balance text-ink-900 sm:text-2xl">
                {t('research.question')}
              </blockquote>
            </figure>

            <p className="text-base leading-relaxed text-pretty text-ink-600">
              {t('research.body2')}
            </p>
          </div>
        </Reveal>

        <Reveal className="lg:col-span-5" delay={0.08}>
          <Card className="flex h-full flex-col p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <p className="mono-label pt-1 text-ink-500">{t('research.paperLabel')}</p>
              <IconTile>
                <IconFileCode className="h-5 w-5" />
              </IconTile>
            </div>

            <h3 className="mt-4 text-xl leading-snug font-bold text-balance text-ink-900">
              {t('research.paperTitle')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-ink-600">
              {t('research.paperSubtitle')}
            </p>

            <dl className="mt-6 grid gap-y-3.5 border-t border-ink-200/70 pt-5">
              {DETAIL_KEYS.map((key) => (
                <div key={key} className="grid grid-cols-[6.5rem_1fr] items-baseline gap-3">
                  <dt className="mono-label text-ink-500">{t(`research.details.${key}`)}</dt>
                  <dd className="text-sm text-ink-700">{t(`research.details.${key}Value`)}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-auto pt-7">
              <Button variant="secondary" size="lg" disabled className="w-full">
                {t('research.ctaLabel')}
              </Button>
              <p className="mt-3 text-xs leading-relaxed text-ink-500">
                {t('research.comingSoonHint')}
              </p>
            </div>
          </Card>
        </Reveal>
      </div>
    </Section>
  )
}
