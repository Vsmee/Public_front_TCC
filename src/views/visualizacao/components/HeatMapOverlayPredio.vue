<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import Konva from 'konva'
import type { DadoMapaCalorApartamento } from '../stores/mapaCalorPredioStore'

// ========================================
// Interfaces
// ========================================

interface ApartamentoGrid {
  id: string
  nome: string
  codigo: string
  andar: number
  posicao: number
  ocupado: boolean
  produtoCount?: number
  alertas?: number
}

interface PredioGrid {
  id: string
  nome: string
  totalAndares: number
  apartamentosPorAndar: number
  apartamentos: ApartamentoGrid[]
}

interface DimensoesCanvas {
  larguraApartamento: number
  alturaApartamento: number
  espacamento: number
  stageWidth: number
  stageHeight: number
  contentWidth: number
  contentHeight: number
}

// ========================================
// Props
// ========================================

interface Props {
  stageRef: any  // Ref do Konva Stage
  predioData: PredioGrid | null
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
  const hex2rgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    return { r, g, b }
  }

  const rgb2hex = (r: number, g: number, b: number) => {
    return '#' + [r, g, b].map(x => {
      const hex = Math.round(x).toString(16)
      return hex.length === 1 ? '0' + hex : hex
    }).join('')
  }

  const c1 = hex2rgb(color1)
  const c2 = hex2rgb(color2)

  const r = c1.r + factor * (c2.r - c1.r)
  const g = c1.g + factor * (c2.g - c1.g)
  const b = c1.b + factor * (c2.b - c1.b)

  return rgb2hex(r, g, b)
}

const calcularCor = (intensidade: number): string => {
  const escala = [
    { valor: 0.0, cor: '#43A047' },
    { valor: 0.25, cor: '#FDD835' },
    { valor: 0.5, cor: '#FB8C00' },
    { valor: 0.75, cor: '#E53935' },
    { valor: 1.0, cor: '#D32F2F' }
  ]

  intensidade = Math.max(0, Math.min(1, intensidade))

  for (let i = 0; i < escala.length - 1; i++) {
    const inicio = escala[i]
    const fim = escala[i + 1]

    if (intensidade >= inicio.valor && intensidade <= fim.valor) {
      const segmentoRange = fim.valor - inicio.valor
      const posicaoNoSegmento = intensidade - inicio.valor
      const fator = posicaoNoSegmento / segmentoRange

      return interpolateColor(inicio.cor, fim.cor, fator)
    }
  }

  return escala[0].cor
}

// ========================================
// Mapeamento: andar_numero → posição visual
// ========================================

// Mapear por andar_numero (backend retorna apartamento por andar)
const mapeamentoPosicoes = computed(() => {
  const mapa = new Map<number, Map<number, { x: number, y: number, apartamento: ApartamentoGrid }>>()

  if (!props.predioData) return mapa

  // Agrupar apartamentos por andar
  props.predioData.apartamentos.forEach(apt => {
    if (!mapa.has(apt.andar)) {
      mapa.set(apt.andar, new Map())
    }

    const posicoes = calcularPosicoesApartamento(apt, props.predioData!.totalAndares, props.predioData!.apartamentosPorAndar)
    mapa.get(apt.andar)!.set(apt.posicao, {
      x: posicoes.x,
      y: posicoes.y,
      apartamento: apt
    })
  })

  return mapa
})

// ========================================
// Cálculos de Posição (seguindo GridPredioKonva)
// ========================================

const calcularPosicoesApartamento = (apartamento: ApartamentoGrid, totalAndares: number, apartamentosPorAndar: number) => {
  const larguraTotal = apartamentosPorAndar * props.dimensoes.larguraApartamento +
                      (apartamentosPorAndar - 1) * props.dimensoes.espacamento
  const xBasePredio = (props.dimensoes.stageWidth - larguraTotal) / 2

  const xApartamento = xBasePredio + calcularPosicaoXApartamento(apartamento.posicao)
  const yApartamento = calcularPosicaoYApartamento(apartamento.andar, totalAndares)

  return { x: xApartamento, y: yApartamento }
}

const calcularPosicaoXApartamento = (posicao: number): number => {
  return (posicao - 1) * (props.dimensoes.larguraApartamento + props.dimensoes.espacamento)
}

const calcularPosicaoYApartamento = (andar: number, totalAndares: number): number => {
  const alturaTotal = totalAndares * props.dimensoes.alturaApartamento
  const margemInferior = 30
  const yBase = props.dimensoes.stageHeight - alturaTotal - margemInferior

  // Inverter ordem: andar 1 embaixo, andares maiores em cima
  return yBase + (totalAndares - andar) * props.dimensoes.alturaApartamento
}

// ========================================
// Renderização
// ========================================

const renderizarOverlay = () => {
  if (!props.stageRef || !props.predioData) {
    return
  }

  const stage = props.stageRef.getNode ? props.stageRef.getNode() : props.stageRef

  if (!stage) {
    return
  }

  // Remover layers anteriores
  const oldOverlay = stage.findOne('.heatmap-overlay-predio')
  if (oldOverlay) oldOverlay.destroy()

  const oldLegend = stage.findOne('.heatmap-legend-predio')
  if (oldLegend) oldLegend.destroy()

  // Criar layer de overlay
  const newOverlayLayer = new Konva.Layer({ name: 'heatmap-overlay-predio' })

  if (!props.dadosMapaCalor || props.dadosMapaCalor.length === 0) {
    return
  }

  // Renderizar círculos com gradiente radial para cada apartamento com dados
  let renderizados = 0
  const radius = Math.min(props.dimensoes.larguraApartamento, props.dimensoes.alturaApartamento) * 0.65

  props.dadosMapaCalor.forEach(dado => {
    // Buscar todas as posições do andar
    const posicoesAndar = mapeamentoPosicoes.value.get(dado.andar_numero)

    if (!posicoesAndar || posicoesAndar.size === 0) {
      return
    }

    // Renderizar para todas as posições do andar
    posicoesAndar.forEach((posicao, posNum) => {
      renderizados++

      const cor = calcularCor(dado.intensidade_normalizada)
      const centerX = posicao.x + props.dimensoes.larguraApartamento / 2
      const centerY = posicao.y + props.dimensoes.alturaApartamento / 2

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

        const tooltipText = `${dado.apartamento_nome}\n` +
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
  })

  stage.add(newOverlayLayer)
  overlayLayer.value = newOverlayLayer

  // Renderizar legenda
  renderizarLegenda(stage)

  newOverlayLayer.batchDraw()
}

const renderizarLegenda = (stage: any) => {
  // Remover legenda anterior se existir
  const oldLegend = stage.findOne('.heatmap-legend-predio')
  if (oldLegend) oldLegend.destroy()

  const newLegendLayer = new Konva.Layer({ name: 'heatmap-legend-predio' })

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
