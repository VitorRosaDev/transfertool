import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Research } from '../components/sections/Research'

describe('Research', () => {
  it('apresenta o estudo de caso e a questao de pesquisa', () => {
    render(<Research />)

    expect(
      screen.getByRole('heading', { name: /parte prática de um estudo de caso/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/tempo de registro e à integridade dos dados/i)).toBeInTheDocument()
  })

  it('usa o titulo final do artigo e declara os limites do caso', () => {
    render(<Research />)

    expect(
      screen.getByText(/coleta móvel de dados e automação robótica de processos/i),
    ).toBeInTheDocument()
    expect(screen.getByText(/caso único, com limites declarados/i)).toBeInTheDocument()
  })

  it('mantem o artigo em estado "em avaliacao", sem link', () => {
    render(<Research />)

    expect(screen.getByRole('button', { name: /artigo em avaliação/i })).toBeDisabled()
    expect(screen.getByText('Entregue para avaliação')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
