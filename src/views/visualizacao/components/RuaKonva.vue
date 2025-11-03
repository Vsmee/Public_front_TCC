<script setup lang="ts">
import { computed } from 'vue'

// Props do componente
interface Props {
  x: number
  y: number
  width: number
  height: number
  codigo: string
  // Props para interatividade
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
  cursor?: string
  listening?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  fill: '#BDBDBD', // Cinza padrão das ruas
  listening: true,
  opacity: 1,
  strokeWidth: 2
})

// Emits para eventos
const emit = defineEmits<{
  click: []
  mousedown: [e: any]
  mouseenter: []
  mouseleave: []
}>()

// ========== CONSTANTES DE DESIGN ==========
const corFundo = computed(() => props.fill)
const corTexto = '#000000' // Preto

// ========== CÁLCULO DE ORIENTAÇÃO E TAMANHO DA FONTE ==========
// Determinar orientação baseada em qual eixo tem mais espaço
const isVertical = computed(() => {
  // Se altura > largura → mais espaço vertical → empilhar letras
  // Se largura > altura → mais espaço horizontal → texto normal
  return props.height > props.width
})

// Calcular tamanho da fonte proporcional ao tamanho do grupo
const fontSize = computed(() => {
  // Usar a menor dimensão como referência, com fator de escala
  const minDimension = Math.min(props.width, props.height)
  // Tamanho base: aproximadamente 40% da menor dimensão
  const baseSize = minDimension * 0.4
  // Limitar entre 10px e 30px
  return Math.max(10, Math.min(30, baseSize))
})

// Preparar texto formatado
const textoFormatado = computed(() => {
  if (isVertical.value) {
    // Mais espaço vertical (altura > largura): empilhar letras verticalmente
    // Exemplo: "RUA A" → "R\nU\nA\n \nA"
    return props.codigo.split('').join('\n')
  } else {
    // Mais espaço horizontal (largura > altura): texto normal
    // Exemplo: "RUA A" → "RUA A"
    return props.codigo
  }
})

// Não precisamos mais de textConfig complexo, sempre será centralizado sem rotação
</script>

<template>
  <v-group
    :config="{
      x: props.x,
      y: props.y,
      listening: props.listening
    }"
    @click="emit('click')"
    @mousedown="(e) => emit('mousedown', e)"
    @mouseenter="emit('mouseenter')"
    @mouseleave="emit('mouseleave')"
  >
    <!-- Retângulo de fundo cinza -->
    <v-rect :config="{
      x: 0,
      y: 0,
      width: props.width,
      height: props.height,
      fill: corFundo,
      stroke: props.stroke || 'black',
      strokeWidth: props.strokeWidth,
      opacity: props.opacity,
      listening: props.listening,
      cursor: props.cursor || 'pointer'
    }" />

    <!-- Texto do código da rua -->
    <v-text :config="{
      x: 0,
      y: 0,
      text: textoFormatado,
      fontSize: fontSize,
      fontFamily: 'Arial, sans-serif',
      fontStyle: 'bold',
      fill: corTexto,
      align: 'center',
      verticalAlign: 'middle',
      width: props.width,
      height: props.height,
      listening: false
    }" />
  </v-group>
</template>
