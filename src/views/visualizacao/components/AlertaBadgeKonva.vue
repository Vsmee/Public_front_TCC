<script setup lang="ts">
import { computed } from 'vue'
import type { BadgeAlerta } from '@/types/alertas'

const props = defineProps<{
  badge: BadgeAlerta
  cellSize: number
  stageScale: number
}>()

const emit = defineEmits<{
  click: [badge: BadgeAlerta]
  mouseenter: [badge: BadgeAlerta, event: any]
  mouseleave: []
}>()

// Pegar a primeira posição do prédio (central)
const posicao = computed(() => {
  if (!props.badge.posicoes || props.badge.posicoes.length === 0) {
    return { x: 0, y: 0 }
  }
  return props.badge.posicoes[0]
})

// Posição do badge (canto superior direito do prédio)
const badgeX = computed(() => posicao.value.x * props.cellSize + props.cellSize - 15)
const badgeY = computed(() => posicao.value.y * props.cellSize + 5)

// Cores baseadas na severidade (estilo Google Maps)
const corBadge = computed(() => {
  const cores = {
    critica: '#DC2626',    // Vermelho forte
    alta: '#EA580C',       // Laranja forte
    atencao: '#F59E0B'     // Amarelo/Laranja
  }
  return cores[props.badge.severidade_maxima]
})

// Tamanho do badge baseado na escala do stage
const badgeSize = computed(() => {
  const baseSize = 24
  // Inverter a escala: quando o stage está mais "zoom out" (scale < 1), badges maiores
  // quando está "zoom in" (scale > 1), badges menores
  return baseSize / Math.max(props.stageScale, 0.5)
})

const fontSize = computed(() => {
  return (11 / Math.max(props.stageScale, 0.5))
})

const strokeWidth = computed(() => {
  return (2 / Math.max(props.stageScale, 0.5))
})

// Config do círculo (fundo do badge)
const circleConfig = computed(() => ({
  x: badgeX.value,
  y: badgeY.value,
  radius: badgeSize.value / 2,
  fill: corBadge.value,
  stroke: '#FFFFFF',
  strokeWidth: strokeWidth.value,
  shadowColor: 'rgba(0, 0, 0, 0.3)',
  shadowBlur: 4 / props.stageScale,
  shadowOffset: { x: 0, y: 2 / props.stageScale },
  shadowOpacity: 0.3,
  listening: true
}))

// Config do texto (número de alertas)
const textConfig = computed(() => ({
  x: badgeX.value,
  y: badgeY.value,
  text: props.badge.total_alertas.toString(),
  fontSize: fontSize.value,
  fontFamily: 'Roboto, Arial, sans-serif',
  fontStyle: 'bold',
  fill: '#FFFFFF',
  align: 'center',
  verticalAlign: 'middle',
  offsetX: 0,
  offsetY: fontSize.value / 2.5,
  listening: false
}))

const handleClick = () => {
  emit('click', props.badge)
}

const handleMouseEnter = (event: any) => {
  emit('mouseenter', props.badge, event)
}

const handleMouseLeave = () => {
  emit('mouseleave')
}
</script>

<template>
  <v-group v-if="badge.posicoes && badge.posicoes.length > 0">
    <!-- Círculo de fundo -->
    <v-circle
      :config="circleConfig"
      @click="handleClick"
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
    />

    <!-- Número de alertas -->
    <v-text :config="textConfig" />
  </v-group>
</template>
