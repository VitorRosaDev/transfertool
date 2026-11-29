export type DownloadPlatform = 'desktop' | 'mobile'

export interface DownloadArtifact {
  id: DownloadPlatform
  /** Nome do arquivo publicado como asset de release. */
  fileName: string
  version: string
  /** Tamanho exibido no card (valor do artefato publicado). */
  size: string
  /** URL direta do asset no repositorio publico de releases. */
  url: string
  /**
   * SHA-256 do asset, para a pessoa conferir o arquivo baixado. Ausente quando a
   * URL foi trocada por variavel de ambiente: o hash e de um arquivo especifico
   * e nao pode acompanhar outro.
   */
  sha256?: string
  /** Falso enquanto o artefato nao estiver publicado => card em estado "em preparacao". */
  available: boolean
}

const FALLBACK_DESKTOP_URL =
  'https://github.com/VitorRosaDev/TransferToolReleases/releases/download/v1.2.0/TransferToolRPA-Setup-1.2.0.exe'

const FALLBACK_MOBILE_URL =
  'https://github.com/VitorRosaDev/TransferToolReleases/releases/download/v1.2.0/TransferTool-1.2.0.apk'

/** Pagina publica que lista todas as releases (usada no QR Code e como fallback). */
export const RELEASES_PAGE_URL =
  import.meta.env.VITE_RELEASES_PAGE_URL?.trim() ||
  'https://github.com/VitorRosaDev/TransferToolReleases/releases'

/**
 * SHA-256 da v1.2.0. Conferido em 29/11/2026: o `digest` que a API do GitHub
 * informa para cada asset bate com o hash dos binarios gerados localmente.
 * Ao publicar uma versao nova, atualize URL, tamanho e hash juntos:
 * `gh api repos/VitorRosaDev/TransferToolReleases/releases/tags/vX.Y.Z --jq '.assets[] | .name, .digest'`
 */
const DESKTOP_SHA256 = '178e0d1bcfdfb7931b2b03a6a6c4869973327f0270f67735ba6a8e4586ee73b9'
const MOBILE_SHA256 = '6875a995ef8df5a331e915b39b0fa30bf240fad1b0ee0d1e308962ad923a6d80'

const desktopUrl = import.meta.env.VITE_DESKTOP_DOWNLOAD_URL?.trim() || FALLBACK_DESKTOP_URL
const mobileUrl = import.meta.env.VITE_MOBILE_DOWNLOAD_URL?.trim() || FALLBACK_MOBILE_URL

/**
 * A v1.2.0 esta publicada no repositorio publico de releases (conferido em
 * 28/11/2026), entao os botoes vem ligados por padrao — no build e no dev.
 * `VITE_RELEASES_READY=false` volta os cards para "em preparacao", util se uma
 * versao nova for anunciada antes de os arquivos subirem.
 */
const releasesReady = import.meta.env.VITE_RELEASES_READY !== 'false'

export const desktopRelease: DownloadArtifact = {
  id: 'desktop',
  fileName: 'TransferToolRPA-Setup-1.2.0.exe',
  version: '1.2.0',
  size: '164 MB',
  url: desktopUrl,
  sha256: desktopUrl === FALLBACK_DESKTOP_URL ? DESKTOP_SHA256 : undefined,
  available: releasesReady,
}

export const mobileRelease: DownloadArtifact = {
  id: 'mobile',
  fileName: 'TransferTool-1.2.0.apk',
  version: '1.2.0',
  size: '96 MB',
  url: mobileUrl,
  sha256: mobileUrl === FALLBACK_MOBILE_URL ? MOBILE_SHA256 : undefined,
  available: releasesReady,
}

/** Ordem de exibicao: o aplicativo movel e o ponto de entrada do fluxo. */
export const downloadArtifacts: readonly DownloadArtifact[] = [mobileRelease, desktopRelease]
