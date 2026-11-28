import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion, type MotionValue } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { MathUtils, PMREMGenerator, type Group } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

import { heroSectionRef } from '../../lib/heroAnchor'
import { IconSmartphone } from '../ui/icons'

type Vec3 = [number, number, number]

/** Peca do cubo: onde ela fica e como ela gira. */
interface CubePart {
  position: Vec3
  rotation: Vec3
}

/** Aresta do cubo. A metade posiciona cada barra e cada quina. */
const EDGE = 2.7
const HALF = EDGE / 2

/**
 * Raio dos tubos, perto da proporcao do icone das duas aplicacoes (la a barra
 * tem ~19% da aresta; aqui, 0,42 para 2,7). Com raio 0,16 o cubo lia como arame.
 */
const THICKNESS = 0.21

/** Azul institucional do logo — o unico acento cromatico da secao. */
const CUBE_COLOR = '#3b76f6'

/**
 * Material: azul com verniz (clearcoat) sobre um mapa de ambiente de sala.
 *
 * Com o ambiente, as arestas ganham reflexo de verdade nas curvas dos
 * cilindros — sem ele, metal ou verniz so refletiriam as luzes diretas e o cubo
 * escureceria contra o fundo do hero.
 */
const METALNESS = 0.1
const ROUGHNESS = 0.28
const CLEARCOAT = 0.25
const CLEARCOAT_ROUGHNESS = 0.2

/**
 * Peso do ambiente no material. A sala do `RoomEnvironment` e clara: com peso
 * cheio ela lava o azul ate um pastel. Baixo assim, sobra o reflexo nas curvas
 * e a cor da marca continua saturada.
 */
const ENV_INTENSITY = 0.5
const SCENE_ENV_INTENSITY = 0.35

/** Luz propria: impede que as arestas apaguem de todo contra o fundo escuro. */
const EMISSIVE_INTENSITY = 0.12

/**
 * Quinas do mesmo raio dos tubos: o canto fecha redondo, como no icone.
 * Tubo e esfera usam a mesma subdivisao fina; com poucos segmentos os dois
 * poligonos nao coincidem e a esfera aparece como um ponto saltado na quina.
 */
const JOINT_RADIUS = THICKNESS
const SEGMENTS = 48

/**
 * Nucleo: a carga que atravessa o sistema — uma folha (o arquivo JSON) com
 * linhas de "codigo" nas duas faces. Fica dentro do cubo vazado e brilha por
 * emissao, sem pos-processamento.
 */
const SHEET_SIZE: Vec3 = [1.2, 1.55, 0.07]
/** Escala da folha inteira (linhas e espacamentos juntos): coadjuvante do cubo. */
const SHEET_SCALE = 0.82
const SHEET_COLOR = '#dbe8fe'
const LINE_COLOR = '#6096fa'
const LINE_HEIGHT = 0.075
/** Largura relativa de cada linha: lembra chaves e valores de um JSON. */
const LINE_WIDTHS = [0.42, 0.66, 0.54, 0.72, 0.36] as const

/** O nucleo segue o ponteiro com parte do ganho da moldura: da profundidade. */
const CORE_PARALLAX = 0.14

/** Flutuacao em repouso (amplitude em unidades de cena e velocidade). */
const FLOAT_AMPLITUDE = 0.06
const FLOAT_SPEED = 0.8
const CORE_FLOAT_SPEED = 1.15

/** Deriva lenta do giro, para o cubo nao parecer congelado sem interacao. */
const DRIFT_AMPLITUDE = 0.06
const DRIFT_SPEED = 0.35

/** Enquanto a folha seguinte cobre o hero, o cubo gira e recua no palco. */
const SCROLL_SPIN = 0.9
const SCROLL_RECEDE = 1.6

/** Repouso em tres quartos: de frente o cubo pareceria uma chapa chapada. */
const REST_TILT: Vec3 = [0.45, -0.55, 0]

/** O quanto o ponteiro inclina o cubo (0 = ignora o mouse, 1 = acompanha tudo). */
const POINTER_TILT = 0.13

/** O giroscopio tem um ganho maior, mas continua limitado para nao distrair. */
const ORIENTATION_TILT = 0.2

/** Inclinacao relativa necessaria para atingir o limite do giro. */
const ORIENTATION_RANGE = 30

/** Fator do `lerp` por quadro: quanto menor, mais lento e mais suave o giro. */
const SMOOTHING = 0.05

/**
 * As 12 arestas de um cubo de aresta `EDGE`. Cada uma vira um cilindro do
 * comprimento do cubo: o eixo Y, no qual o cilindro nasce, e girado para o eixo
 * da aresta.
 */
const EDGES: readonly CubePart[] = [
  // Arestas verticais (eixo Y): o cilindro ja nasce alinhado a elas.
  { position: [HALF, 0, HALF], rotation: [0, 0, 0] },
  { position: [-HALF, 0, HALF], rotation: [0, 0, 0] },
  { position: [HALF, 0, -HALF], rotation: [0, 0, 0] },
  { position: [-HALF, 0, -HALF], rotation: [0, 0, 0] },

  // Arestas horizontais (eixo X): 90 graus em Z.
  { position: [0, HALF, HALF], rotation: [0, 0, Math.PI / 2] },
  { position: [0, -HALF, HALF], rotation: [0, 0, Math.PI / 2] },
  { position: [0, HALF, -HALF], rotation: [0, 0, Math.PI / 2] },
  { position: [0, -HALF, -HALF], rotation: [0, 0, Math.PI / 2] },

  // Arestas de profundidade (eixo Z): 90 graus em X.
  { position: [HALF, HALF, 0], rotation: [Math.PI / 2, 0, 0] },
  { position: [-HALF, HALF, 0], rotation: [Math.PI / 2, 0, 0] },
  { position: [HALF, -HALF, 0], rotation: [Math.PI / 2, 0, 0] },
  { position: [-HALF, -HALF, 0], rotation: [Math.PI / 2, 0, 0] },
]

/** As 8 quinas: esferas do tamanho da grossura fecham as emendas das barras. */
const VERTICES: readonly Vec3[] = [
  [HALF, HALF, HALF],
  [-HALF, HALF, HALF],
  [HALF, -HALF, HALF],
  [-HALF, -HALF, HALF],
  [HALF, HALF, -HALF],
  [-HALF, HALF, -HALF],
  [HALF, -HALF, -HALF],
  [-HALF, -HALF, -HALF],
]

/**
 * Material unico das barras e das quinas: mesma cor, mesmo acabamento e mesma
 * luz propria, para que as 20 pecas leiam como um so cubo.
 */
function CubeMaterial() {
  return (
    <meshPhysicalMaterial
      color={CUBE_COLOR}
      emissive={CUBE_COLOR}
      emissiveIntensity={EMISSIVE_INTENSITY}
      metalness={METALNESS}
      roughness={ROUGHNESS}
      clearcoat={CLEARCOAT}
      clearcoatRoughness={CLEARCOAT_ROUGHNESS}
      envMapIntensity={ENV_INTENSITY}
    />
  )
}

/**
 * Mapa de ambiente gerado na hora (`RoomEnvironment`, que vem com o `three`).
 *
 * Evita baixar um HDR e evita o `drei`: o PMREM pre-filtra a sala uma vez por
 * renderer. A textura entra na cena de forma declarativa (`attach`), e o R3F a
 * desliga do `scene.environment` ao desmontar; o descarte fica no efeito.
 */
function RoomLighting() {
  const gl = useThree((state) => state.gl)

  const texture = useMemo(() => {
    if (!gl) return null

    const pmrem = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const map = pmrem.fromScene(room, 0.04).texture
    room.dispose()
    pmrem.dispose()

    return map
  }, [gl])

  useEffect(() => () => texture?.dispose(), [texture])

  return texture ? <primitive object={texture} attach="environment" /> : null
}

/**
 * Folha de payload: o arquivo que o celular gera e o robo consome.
 *
 * As linhas ficam nas duas faces para o nucleo continuar legivel quando o cubo
 * gira e mostra o verso.
 */
function PayloadSheet() {
  const [width, height, depth] = SHEET_SIZE
  const top = height / 2 - 0.26
  const left = -width / 2 + 0.16

  return (
    <group scale={SHEET_SCALE}>
      <mesh>
        <boxGeometry args={SHEET_SIZE} />
        <meshPhysicalMaterial
          color={SHEET_COLOR}
          emissive={CUBE_COLOR}
          emissiveIntensity={0.18}
          roughness={0.35}
          clearcoat={0.6}
          transparent
          opacity={0.92}
        />
      </mesh>

      {[1, -1].map((face) =>
        LINE_WIDTHS.map((ratio, index) => {
          const lineWidth = (width - 0.32) * ratio

          return (
            <mesh
              key={`line-${face}-${index}`}
              position={[
                left + lineWidth / 2,
                top - index * 0.2,
                (face * depth) / 2 + face * 0.004,
              ]}
            >
              <boxGeometry args={[lineWidth, LINE_HEIGHT, 0.006]} />
              <meshBasicMaterial color={LINE_COLOR} toneMapped={false} />
            </mesh>
          )
        }),
      )}
    </group>
  )
}

/** Ponteiro normalizado (-1 a 1) nos dois eixos, medido sobre o hero. */
interface PointerOffset {
  x: number
  y: number
}

interface RotationInput extends PointerOffset {
  active: boolean
}

interface OrientationPermissionAPI {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

function getOrientationPermissionAPI(): OrientationPermissionAPI | null {
  if (typeof DeviceOrientationEvent === 'undefined') return null
  return DeviceOrientationEvent as typeof DeviceOrientationEvent & OrientationPermissionAPI
}

function updateOrientation(
  event: DeviceOrientationEvent,
  orientation: RotationInput,
  baseline: { current: { beta: number; gamma: number } | null },
) {
  if (event.beta === null || event.gamma === null) return

  if (!baseline.current) {
    baseline.current = { beta: event.beta, gamma: event.gamma }
    orientation.x = 0
    orientation.y = 0
    orientation.active = true
    return
  }

  orientation.x = MathUtils.clamp((event.gamma - baseline.current.gamma) / ORIENTATION_RANGE, -1, 1)
  orientation.y = MathUtils.clamp((event.beta - baseline.current.beta) / ORIENTATION_RANGE, -1, 1)
  orientation.active = true
}

function useDeviceOrientation(still: boolean) {
  const orientation = useRef<RotationInput>({ x: 0, y: 0, active: false })
  const baseline = useRef<{ beta: number; gamma: number } | null>(null)
  const listener = useRef<((event: DeviceOrientationEvent) => void) | null>(null)
  const permissionAPI = getOrientationPermissionAPI()
  const [permissionPrompt, setPermissionPrompt] = useState(
    () => !still && typeof permissionAPI?.requestPermission === 'function',
  )

  useEffect(() => {
    if (still || !permissionAPI || typeof permissionAPI.requestPermission === 'function') return

    baseline.current = null
    const handleOrientation = (event: DeviceOrientationEvent) =>
      updateOrientation(event, orientation.current, baseline)
    listener.current = handleOrientation
    window.addEventListener('deviceorientation', handleOrientation)

    return () => {
      if (listener.current) {
        window.removeEventListener('deviceorientation', listener.current)
        listener.current = null
      }
      orientation.current = { x: 0, y: 0, active: false }
      baseline.current = null
    }
  }, [permissionAPI, still])

  const requestPermission = async () => {
    if (!permissionAPI?.requestPermission || listener.current) return
    try {
      const permission = await permissionAPI.requestPermission()
      if (permission === 'granted') {
        baseline.current = null
        const handleOrientation = (event: DeviceOrientationEvent) =>
          updateOrientation(event, orientation.current, baseline)
        listener.current = handleOrientation
        window.addEventListener('deviceorientation', handleOrientation)
      }
    } catch {
      orientation.current.active = false
    } finally {
      setPermissionPrompt(false)
    }
  }

  return { orientation, permissionPrompt, requestPermission }
}

/**
 * Posicao do ponteiro relativa ao hero inteiro, de -1 a 1 nos dois eixos.
 *
 * O `state.pointer` do R3F e normalizado pela caixa do proprio canvas — aqui
 * isso seria so a coluna da direita —, entao o cubo reagiria apenas enquanto o
 * ponteiro estivesse sobre ela. Medindo o retangulo da secao, o cubo responde a
 * largura toda do hero, inclusive com o ponteiro sobre o texto, e volta a pose
 * de repouso quando o visitante sai da secao.
 */
function usePointerInHero() {
  const pointer = useRef<PointerOffset>({ x: 0, y: 0 })

  useEffect(() => {
    const hero = heroSectionRef.current
    if (!hero) return

    const handlePointerMove = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    }

    const handlePointerLeave = () => {
      pointer.current.x = 0
      pointer.current.y = 0
    }

    hero.addEventListener('pointermove', handlePointerMove)
    hero.addEventListener('pointerleave', handlePointerLeave)

    return () => {
      hero.removeEventListener('pointermove', handlePointerMove)
      hero.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [])

  return pointer
}

/**
 * Cubo vazado azul: 12 cilindros nas arestas, 8 esferas nas quinas e, dentro, a
 * folha de payload.
 *
 * Tres camadas, cada uma com um so trabalho:
 * - `float`: flutuacao em repouso e recuo enquanto a folha seguinte cobre o hero;
 * - `frame`: o giro, que persegue o ponteiro (ou o giroscopio) com interpolacao;
 * - `core`: a folha, que segue o ponteiro com ganho menor (parallax interno).
 *
 * Com `prefers-reduced-motion` o alvo volta a ser a pose de repouso, sem
 * flutuacao nem deriva, e o palco desenha sob demanda.
 */
function HollowCube({
  still,
  pointer,
  orientation,
  progress,
}: {
  still: boolean
  pointer: RefObject<PointerOffset>
  orientation: RefObject<RotationInput>
  progress?: MotionValue<number>
}) {
  const floatRef = useRef<Group>(null)
  const frameRef = useRef<Group>(null)
  const coreRef = useRef<Group>(null)

  useFrame((state) => {
    const frame = frameRef.current
    if (!frame) return

    const time = still ? 0 : state.clock.elapsedTime
    const covered = still ? 0 : (progress?.get() ?? 0)
    const input = orientation.current.active ? orientation.current : pointer.current
    const tilt = orientation.current.active ? ORIENTATION_TILT : POINTER_TILT

    // O ponteiro vai de -1 a 1 nos dois eixos; a soma tem o sinal de Y invertido
    // para o cubo virar como se o visitante o empurrasse. A deriva e o giro do
    // scroll somam por cima, e os dois sao zero em repouso absoluto.
    const drift = Math.sin(time * DRIFT_SPEED) * DRIFT_AMPLITUDE
    const targetX = REST_TILT[0] - (still ? 0 : input.y * tilt)
    const targetY = REST_TILT[1] + (still ? 0 : input.x * tilt) + drift + covered * SCROLL_SPIN

    frame.rotation.x = MathUtils.lerp(frame.rotation.x, targetX, SMOOTHING)
    frame.rotation.y = MathUtils.lerp(frame.rotation.y, targetY, SMOOTHING)

    const float = floatRef.current
    if (float) {
      float.position.y = Math.sin(time * FLOAT_SPEED) * FLOAT_AMPLITUDE
      float.position.z = MathUtils.lerp(float.position.z, -covered * SCROLL_RECEDE, SMOOTHING * 2)
    }

    const core = coreRef.current
    if (core) {
      const parallax = still ? 0 : CORE_PARALLAX
      // Fase deslocada da moldura (+1 rad), para a folha nao boiar em bloco com
      // o cubo; em repouso absoluto o termo sai inteiro, sem offset residual.
      const bob = still ? 0 : Math.sin(time * CORE_FLOAT_SPEED + 1) * FLOAT_AMPLITUDE
      core.position.x = MathUtils.lerp(core.position.x, input.x * parallax, SMOOTHING)
      core.position.y = MathUtils.lerp(core.position.y, input.y * parallax + bob, SMOOTHING)
    }
  })

  return (
    <group ref={floatRef}>
      <group ref={frameRef} rotation={REST_TILT}>
        {EDGES.map((edge, index) => (
          <mesh key={`edge-${index}`} position={edge.position} rotation={edge.rotation}>
            {/* Cilindro: raio superior, raio inferior, altura, segmentos radiais. */}
            <cylinderGeometry args={[THICKNESS, THICKNESS, EDGE, SEGMENTS, 1, true]} />
            <CubeMaterial />
          </mesh>
        ))}

        {VERTICES.map((position, index) => (
          <mesh key={`vertex-${index}`} position={position}>
            <sphereGeometry args={[JOINT_RADIUS, SEGMENTS, SEGMENTS]} />
            <CubeMaterial />
          </mesh>
        ))}

        <group ref={coreRef}>
          <PayloadSheet />
          {/* Luz que sai do nucleo: acende o lado de dentro das arestas. */}
          <pointLight color={LINE_COLOR} intensity={1.2} distance={4} decay={2} />
        </group>
      </group>
    </group>
  )
}

interface TransferCoreCanvasProps {
  className?: string
  /** Quanto a folha seguinte ja cobriu o hero (0 a 1), vindo do scroll. */
  progress?: MotionValue<number>
  /**
   * Falso quando o hero esta coberto: a folha continua presa (sticky) atras das
   * outras, entao o laco de animacao pararia de valer a pena sem ninguem ver.
   */
  active?: boolean
}

/**
 * Nucleo do TransferTool na dobra inicial: um cubo vazado azul carregando a
 * folha de payload — a carga atravessando o sistema — que gira conforme o
 * ponteiro (ou a inclinacao do celular) e recua quando a pagina segue.
 *
 * Renderizado com React Three Fiber sobre o `three`: iluminacao e material de
 * verdade, ao custo de carregar a biblioteca 3D no bundle.
 */
export function TransferCoreCanvas({
  className = '',
  progress,
  active = true,
}: TransferCoreCanvasProps) {
  const { t } = useTranslation()
  const shouldReduceMotion = useReducedMotion()
  const still = shouldReduceMotion ?? false
  const pointer = usePointerInHero()
  const { orientation, permissionPrompt, requestPermission } = useDeviceOrientation(still)

  return (
    <div className={className}>
      <Canvas
        aria-hidden="true"
        className="h-full w-full"
        camera={{ position: [0, 0, 7], fov: 50 }}
        dpr={[1, 2]}
        frameloop={still || !active ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true }}
        // Peso global do mapa de ambiente: a sala e branca e, em cheio, o
        // reflexo de Fresnel nas curvas dos cilindros lava o azul ate um pastel.
        scene={{ environmentIntensity: SCENE_ENV_INTENSITY }}
      >
        <RoomLighting />
        <ambientLight intensity={0.25} />
        {/* Luz + contra-luz: desenham o volume das barras sobre o ambiente. */}
        <directionalLight position={[5, 5, 5]} intensity={0.9} />
        <directionalLight position={[-5, -5, -2]} intensity={0.6} />

        <HollowCube still={still} pointer={pointer} orientation={orientation} progress={progress} />
      </Canvas>

      {permissionPrompt ? (
        <button
          type="button"
          onClick={() => void requestPermission()}
          className="absolute inset-x-0 bottom-2 z-10 mx-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-white/20 bg-void-900/80 px-4 text-xs font-medium text-white shadow-sm backdrop-blur transition-colors hover:bg-void-800 lg:hidden"
        >
          <IconSmartphone aria-hidden="true" className="h-4 w-4" />
          {t('hero.motion.enable')}
        </button>
      ) : null}
    </div>
  )
}
