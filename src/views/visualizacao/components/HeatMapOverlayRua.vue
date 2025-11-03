<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import Konva from 'konva'
import type { DadoMapaCalorApartamento } from '../stores/mapaCalorRuaStore'

// ========================================
// Interfaces
// ========================================

interface PredioRua {
  id: string
  nome: string
  posicaoNaRua: number
  totalAndares: number
}

interface ApartamentoRua {
  id: string
  nome: string
  ocupado: boolean
}

interface AndarPredio {
  id: string
  numero: number
  apartamentos: ApartamentoRua[] // Múltiplos apartamentos por andar
}

interface DimensoesCanvas {
  larguraPredio: number
  alturaApartamento: number
  espacamentoPredios: number
  stageWidth: number
  stageHeight: number
}

// ========================================
// Props
// ========================================

interface Props {
  stageRef: any  // Ref do Konva Stage
  predios: PredioRua[]
  andaresPorPredio: Map<string, AndarPredio[]>
  dadosMapaCalor: DadoMapaCalorApartamento[]
  dimensoes: DimensoesCanvas
}

const props = defineProps<Props>()

// ========================================
// Estados
// ========================================

const overlayLayer = ref<Konva.Layer | null>(null)
const legendaLayer = ref<Konva.Layer | null>(null)
const legendaExpandida = ref(true)
const tooltipVisible = ref(false)
const tooltipData = ref<any>(null)

// ========================================
// Escala de Cores
// ========================================

const escalaLegenda = [
  {
    cor: '#E53935',
    faixa: '75-100%',
    descricao: 'Sobrecarga',
    intensidadeMin: 0.75
  },
  {
    cor: '#FB8C00',
    faixa: '50-75%',
    descricao: 'Alta movimentação',
    intensidadeMin: 0.5
  },
  {
    cor: '#FDD835',
    faixa: '25-50%',
    descricao: 'Zona ativa',
    intensidadeMin: 0.25
  },
  {
    cor: '#43A047',
    faixa: '0-25%',
    descricao: 'Baixa atividade',
    intensidadeMin: 0.0
  },
  {
    cor: '#FFFFFF',
    faixa: 'Sem dados',
    descricao: 'Sem atividade',
    intensidadeMin: -1
  }
]

/**
 * Interpola entre duas cores RGB
 */
const interpolateColor = (color1: string, color2: string, factor: number): string => {
  // Converter hex para RGB
  const hex2rgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return { r, g, b }
  }

  // Converter RGB para hex
  const rgb2hex = (r: number, g: number, b: number) => {
    return '#' + [r, g, b].map(x => {
      const hex = Math.round(x).toString(16)
      return hex.length === 1 ? '0' + hex : hex
    }).join('')
  }

  const c1 = hex2rgb(color1)
  const c2 = hex2rgb(color2)

  // Interpolar cada canal
  const r = c1.r + factor * (c2.r - c1.r)
  const g = c1.g + factor * (c2.g - c1.g)
  const b = c1.b + factor * (c2.b - c1.b)

  return rgb2hex(r, g, b)
}

/**
 * Calcula cor baseada em intensidade normalizada (0-1) com gradiente contínuo
 */
const calcularCor = (intensidade: number): string => {
  // Pontos de cor na escala (incluindo 100% como ponto final)
  const escala = [
    { valor: 0.0, cor: '#43A047' },   // Verde (0%)
    { valor: 0.25, cor: '#FDD835' },  // Amarelo (25%)
    { valor: 0.5, cor: '#FB8C00' },   // Laranja (50%)
    { valor: 0.75, cor: '#E53935' },  // Vermelho (75%)
    { valor: 1.0, cor: '#D32F2F' }    // Vermelho escuro (100%)
  ]

  // Garantir que intensidade está no intervalo [0, 1]
  intensidade = Math.max(0, Math.min(1, intensidade))

  // Encontrar o segmento correto
  for (let i = 0; i < escala.length - 1; i++) {
    const inicio = escala[i]
    const fim = escala[i + 1]

    if (intensidade >= inicio.valor && intensidade <= fim.valor) {
      // Calcular fator de interpolação dentro do segmento (0 a 1)
      const segmentoRange = fim.valor - inicio.valor
      const posicaoNoSegmento = intensidade - inicio.valor
      const fator = posicaoNoSegmento / segmentoRange

      // Interpolar entre as duas cores
      return interpolateColor(inicio.cor, fim.cor, fator)
    }
  }

  // Fallback
  return escala[0].cor
}

// ========================================
// Mapeamento: apartamento_id → posição visual
// ========================================

// Mapear por predio_id + andar_numero (ao invés de apartamento_id)
const mapeamentoPosicoes = computed(() => {
  const mapa = new Map<string, {
    x: number
    y: number
    predio: string
    andar: number
  }>()

  props.predios.forEach((predio) => {
    const andares = props.andaresPorPredio.get(predio.id) || []

    const xPredio = calcularPosicaoPredio(predio.posicaoNaRua)

    andares.forEach((andar) => {
      const yAndar = calcularPosicaoApartamento(andar.numero, andares.length)

      // Chave: "predio_id-andar_numero" (ex: "42-1", "42-2")
      const chave = `${predio.id}-${andar.numero}`

      mapa.set(chave, {
        x: xPredio,
        y: yAndar,
        predio: predio.nome,
        andar: andar.numero
      })
    })
  })

  return mapa
})

// ========================================
// Cálculos de Posição (EXATAMENTE iguais ao VistaLateralRua)
// ========================================

const calcularPosicaoPredio = (posicaoNaRua: number): number => {
  const numeroPredios = props.predios.length || 1
  const espacamento = props.dimensoes.espacamentoPredios
  const larguraPredio = props.dimensoes.larguraPredio

  // Calcular largura total ocupada pelos prédios
  const larguraTotalPredios = (larguraPredio * numeroPredios) + (espacamento * (numeroPredios + 1))

  // Calcular margem esquerda para centralizar os prédios
  const margemEsquerda = (props.dimensoes.stageWidth - larguraTotalPredios) / 2

  // Posição X do prédio = margem + espaçamentos anteriores + largura dos prédios anteriores
  return margemEsquerda + (posicaoNaRua - 1) * (larguraPredio + espacamento) + espacamento
}

const calcularPosicaoApartamento = (numeroAndar: number, totalAndares: number): number => {
  const alturaRua = 40 // Usar altura original para posicionar apartamentos (não subir)
  const margemInferior = 8 // Margem inferior (ajustado para 80%)
  const margemSuperior = 16 // Margem superior (ajustado para 80%)

  // Posição Y do primeiro andar (logo acima da rua)
  const yPrimeiroAndar = props.dimensoes.stageHeight - alturaRua - margemInferior - props.dimensoes.alturaApartamento

  // Inverter ordem: andar 1 embaixo, andares maiores em cima
  return yPrimeiroAndar - ((numeroAndar - 1) * props.dimensoes.alturaApartamento)
}

// ========================================
// Renderização
// ========================================

const renderizarOverlay = () => {
  if (!props.stageRef) {
    return
  }

  const stage = props.stageRef.getNode ? props.stageRef.getNode() : props.stageRef

  if (!stage) {
    return
  }

  // Remover layers anteriores
  const oldOverlay = stage.findOne('.heatmap-overlay-rua')
  if (oldOverlay) oldOverlay.destroy()

  const oldLegend = stage.findOne('.heatmap-legend-rua')
  if (oldLegend) oldLegend.destroy()

  // Criar layer de overlay
  const newOverlayLayer = new Konva.Layer({ name: 'heatmap-overlay-rua' })

  // Renderizar círculos com gradiente radial para cada apartamento com dados
  let renderizados = 0
  const radius = Math.min(props.dimensoes.larguraPredio, props.dimensoes.alturaApartamento) * 0.65

  props.dadosMapaCalor.forEach(dado => {
    // Buscar posição usando predio_id + andar_numero
    const chave = `${dado.predio_id}-${dado.andar_numero}`

    const pos = mapeamentoPosicoes.value.get(chave)
    if (!pos) {
      return
    }

    renderizados++

    const cor = calcularCor(dado.intensidade_normalizada)
    const centerX = pos.x + props.dimensoes.larguraPredio / 2
    const centerY = pos.y + props.dimensoes.alturaApartamento / 2

    const circle = new Konva.Circle({
      x: centerX,
      y: centerY,
      radius: radius,
      fillRadialGradientStartPoint: { x: 0, y: 0 },
      fillRadialGradientStartRadius: 0,
      fillRadialGradientEndPoint: { x: 0, y: 0 },
      fillRadialGradientEndRadius: radius,
      fillRadialGradientColorStops: [
        0, cor,
        0.5, cor,
        0.8, cor + '80',
        1, cor + '00'
      ],
      opacity: 0.5,
      listening: true
    })

    // Tooltip on hover
    circle.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'

      // Criar tooltip nativo Konva
      const tooltipText = `${dado.apartamento_nome}\n` +
        `Prédio: ${dado.predio_nome}\n` +
        `Andar: ${dado.andar_numero}\n` +
        `${dado.total_movimentacoes ? 'Movimentações: ' + dado.total_movimentacoes : 'Volumes: ' + dado.total_volumes}\n` +
        `Intensidade: ${dado.percentual}%`

      const tooltip = new Konva.Label({
        x: centerX + radius + 10,
        y: centerY,
        opacity: 0.95
      })

      tooltip.add(
        new Konva.Tag({
          fill: '#333',
          pointerDirection: 'left',
          pointerWidth: 10,
          pointerHeight: 10,
          lineJoin: 'round',
          shadowColor: 'black',
          shadowBlur: 10,
          shadowOpacity: 0.5,
          shadowOffsetX: 2,
          shadowOffsetY: 2
        })
      )

      tooltip.add(
        new Konva.Text({
          text: tooltipText,
          fontFamily: 'Roboto, sans-serif',
          fontSize: 12,
          padding: 10,
          fill: 'white'
        })
      )

      newOverlayLayer.add(tooltip)
      newOverlayLayer.batchDraw()

      circle.on('mouseleave', () => {
        document.body.style.cursor = 'default'
        tooltip.destroy()
        newOverlayLayer.batchDraw()
      })
    })

    newOverlayLayer.add(circle)
  })

  stage.add(newOverlayLayer)
  overlayLayer.value = newOverlayLayer

  // Renderizar legenda
  renderizarLegenda(stage)

  newOverlayLayer.batchDraw()
}

const renderizarLegenda = (stage: any) => {
  // Remover legenda anterior se existir
  const oldLegend = stage.findOne('.heatmap-legend-rua')
  if (oldLegend) oldLegend.destroy()

  const newLegendLayer = new Konva.Layer({ name: 'heatmap-legend-rua' })

  const group = new Konva.Group({
    x: props.dimensoes.stageWidth - 200,
    y: 20
  })

  // Background da legenda
  const background = new Konva.Rect({
    x: 0,
    y: 0,
    width: 180,
    height: legendaExpandida.value ? 220 : 45,
    fill: 'white',
    stroke: '#ccc',
    strokeWidth: 2,
    cornerRadius: 8,
    shadowBlur: 10,
    shadowOpacity: 0.3
  })

  group.add(background)

  // Título
  const titulo = new Konva.Text({
    x: 15,
    y: 15,
    text: 'Legenda',
    fontSize: 15,
    fontStyle: 'bold',
    fontFamily: 'Roboto, sans-serif',
    fill: '#333'
  })

  group.add(titulo)

  // Toggle (clicável)
  const toggle = new Konva.Text({
    x: 150,
    y: 15,
    text: legendaExpandida.value ? '▲' : '▼',
    fontSize: 14,
    fontFamily: 'Roboto, sans-serif',
    fill: '#666'
  })

  // Área clicável do header
  const clickArea = new Konva.Rect({
    x: 0,
    y: 0,
    width: 180,
    height: 40,
    fill: 'transparent'
  })

  clickArea.on('click', () => {
    legendaExpandida.value = !legendaExpandida.value
    renderizarLegenda(stage)
  })

  clickArea.on('mouseenter', () => {
    document.body.style.cursor = 'pointer'
  })

  clickArea.on('mouseleave', () => {
    document.body.style.cursor = 'default'
  })

  group.add(toggle)
  group.add(clickArea)

  // Conteúdo expandido
  if (legendaExpandida.value) {
    escalaLegenda.forEach((item, i) => {
      // Círculo de cor
      const circle = new Konva.Circle({
        x: 25,
        y: 60 + i * 32,
        radius: 10,
        fill: item.cor,
        stroke: '#000',
        strokeWidth: 1
      })

      group.add(circle)

      // Faixa
      const faixa = new Konva.Text({
        x: 40,
        y: 54 + i * 32,
        text: item.faixa,
        fontSize: 11,
        fontStyle: 'bold',
        fontFamily: 'Roboto, sans-serif',
        fill: '#333'
      })

      group.add(faixa)

      // Descrição
      const descricao = new Konva.Text({
        x: 40,
        y: 66 + i * 32,
        text: item.descricao,
        fontSize: 9,
        fontFamily: 'Roboto, sans-serif',
        fill: '#666'
      })

      group.add(descricao)
    })
  }

  newLegendLayer.add(group)
  stage.add(newLegendLayer)
  legendaLayer.value = newLegendLayer
  newLegendLayer.batchDraw()
}

const destruirOverlay = () => {
  if (overlayLayer.value) {
    overlayLayer.value.destroy()
    overlayLayer.value = null
  }
  if (legendaLayer.value) {
    legendaLayer.value.destroy()
    legendaLayer.value = null
  }
}

// ========================================
// Lifecycle e Watchers
// ========================================

watch(() => props.dadosMapaCalor, async (novos) => {
  if (novos && novos.length > 0) {
    await nextTick()
    renderizarOverlay()
  } else {
    destruirOverlay()
  }
}, { deep: true, immediate: true })

watch(() => props.stageRef, (novo) => {
  if (novo && props.dadosMapaCalor.length > 0) {
    nextTick(() => renderizarOverlay())
  }
})

onMounted(() => {
  if (props.dadosMapaCalor.length > 0) {
    nextTick(() => renderizarOverlay())
  }
})

onUnmounted(() => {
  destruirOverlay()
})
</script>

<template>
  <!-- Componente headless - sem template visível -->
  <div style="display: none;"></div>
</template>
