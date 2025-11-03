<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue'

// Props do componente
interface Props {
  x: number
  y: number
  width: number
  height: number
  codigo: string
  ocupado?: boolean
  // Props para interatividade
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
  draggable?: boolean
  dragBoundFunc?: (pos: any) => any
  cursor?: string
  listening?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  ocupado: false,
  draggable: false,
  listening: true,
  opacity: 1
})

// Emits para eventos
const emit = defineEmits<{
  click: []
  mousedown: [e: any]
  mouseenter: []
  mouseleave: []
  dragstart: [e: any]
  dragmove: [e: any]
  dragend: [e: any]
}>()

// Ref para o grupo Konva
const groupRef = ref<any>(null)

// Expor métodos para acesso externo
defineExpose({
  getNode: () => groupRef.value?.getNode()
})

// Handlers para repassar eventos ao pai
const handleDragStart = (e: any) => {
  emit('dragstart', e)
}

const handleDragMove = (e: any) => {
  emit('dragmove', e)
}

const handleDragEnd = (e: any) => {
  emit('dragend', e)
}

// ========== CONSTANTES DE DESIGN ==========
const vigaWidth = 18           // Largura das vigas verticais azuis
const vigaLaranja = 13         // Altura das vigas horizontais laranjas
const conectorSize = 18        // Tamanho dos conectores de canto
const marginPallet = 8         // Margem entre estrutura e pallet
const alturaPezinho = 10        // Altura dos pezinhos do pallet
const larguraPezinho = 18      // Largura de cada pezinho
const numFuros = 7             // Número de furos nas vigas azuis
const espacamentoFuros = 14    // Espaçamento vertical entre furos
const raioFuro = 2             // Raio dos furos brancos

// ========== PALETA DE CORES ==========
const azulViga = '#0066FF'         // Azul das vigas verticais
const laranjaViga = '#FF6600'      // Laranja das vigas horizontais
const bege = '#F4DDB3'             // Bege do pallet
const marromPezinho = '#D4AA73'    // Marrom dos pezinhos

// Cor efetiva do pallet (pode ser sobrescrita por fill prop para rastreamento)
const corPallet = computed(() => props.fill || bege)
</script>

<template>
  <v-group
    ref="groupRef"
    :config="{
      x: props.x,
      y: props.y,
      draggable: props.draggable,
      dragBoundFunc: props.dragBoundFunc,
      opacity: props.opacity,
      listening: props.listening
    }"
    @click="emit('click')"
    @mousedown="(e) => emit('mousedown', e)"
    @mouseenter="emit('mouseenter')"
    @mouseleave="emit('mouseleave')"
    @dragstart="handleDragStart"
    @dragmove="handleDragMove"
    @dragend="handleDragEnd"
  >
    <!-- Retângulo de fundo cinza (mesma cor da rua) -->
    <v-rect :config="{
      x: 0,
      y: 0,
      width: props.width ,
      height: props.height+10,
      fill: '#BDBDBD',
      listening: false
    }" />

    <!-- Retângulo invisível para captura de eventos (cobre toda a área) -->
    <v-rect :config="{
      x: 0,
      y: 0,
      width: props.width,
      height: props.height,
      fill: 'transparent',
      listening: props.listening,
      cursor: props.cursor || 'pointer'
    }" />

    <!-- ========== VIGAS VERTICAIS AZUIS ========== -->
    <!-- Viga Esquerda -->
    <v-rect :config="{
      x: 0,
      y: 0,
      width: vigaWidth,
      height: props.height,
      fill: azulViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- Viga Direita -->
    <v-rect :config="{
      x: props.width - vigaWidth,
      y: 0,
      width: vigaWidth,
      height: props.height,
      fill: azulViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- ========== FUROS NAS VIGAS AZUIS ========== -->
    <!-- Viga Esquerda - furos -->
    <v-circle
      v-for="n in numFuros"
      :key="`furo-esq-${n}`"
      :config="{
        x: vigaWidth / 2,
        y: vigaLaranja + 10 + (n * espacamentoFuros),
        radius: raioFuro,
        fill: 'white',
        stroke: 'black',
        strokeWidth: 0.5
      }"
    />

    <!-- Viga Direita - furos -->
    <v-circle
      v-for="n in numFuros"
      :key="`furo-dir-${n}`"
      :config="{
        x: props.width - (vigaWidth / 2),
        y: vigaLaranja + 10 + (n * espacamentoFuros),
        radius: raioFuro,
        fill: 'white',
        stroke: 'black',
        strokeWidth: 0.5
      }"
    />

    <!-- ========== CONECTORES DE CANTO LARANJAS ========== -->
    <!-- Superior Esquerdo -->
    <v-rect :config="{
      x: 0,
      y: 0,
      width: conectorSize,
      height: conectorSize + 6,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- Superior Direito -->
    <v-rect :config="{
      x: props.width - conectorSize,
      y: 0,
      width: conectorSize,
      height: conectorSize + 6,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- Inferior Esquerdo -->
    <v-rect :config="{
      x: 0,
      y: props.height - conectorSize +3,
      width: conectorSize,
      height: conectorSize + 6,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- Inferior Direito -->
    <v-rect :config="{
      x: props.width - conectorSize,
      y: props.height - conectorSize + 3,
      width: conectorSize,
      height: conectorSize + 6,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />

    <!-- ========== VIGAS HORIZONTAIS LARANJAS (VERSÃO 5 - EFEITO 3D) ========== -->
    <!-- VIGA SUPERIOR -->
    <v-rect :config="{
      x: vigaWidth,
      y: 4,
      width: props.width - (vigaWidth * 2),
      height: vigaLaranja,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />
    <!-- Highlight (luz no topo) -->
    <v-rect :config="{
      x: vigaWidth + 2,
      y: 6,
      width: props.width - (vigaWidth * 2) - 4,
      height: 3,
      fill: '#FF8833',
      opacity: 0.6
    }" />
    <!-- Shadow (sombra na base) -->
    <v-rect :config="{
      x: vigaWidth + 2,
      y: vigaLaranja + 1,
      width: props.width - (vigaWidth * 2) - 4,
      height: 3,
      fill: '#CC4400',
      opacity: 0.4
    }" />

    <!-- VIGA INFERIOR -->
    <v-rect :config="{
      x: vigaWidth,
      y: props.height - vigaLaranja + 5,
      width: props.width - (vigaWidth * 2),
      height: vigaLaranja,
      fill: laranjaViga,
      stroke: 'black',
      strokeWidth: 2
    }" />
    <!-- Highlight -->
    <v-rect :config="{
      x: vigaWidth + 2,
      y: props.height - vigaLaranja + 7,
      width: props.width - (vigaWidth * 2) - 4,
      height: 3,
      fill: '#FF8833',
      opacity: 0.6
    }" />
    <!-- Shadow -->
    <v-rect :config="{
      x: vigaWidth + 2,
      y: props.height - 3,
      width: props.width - (vigaWidth * 2) - 4,
      height: 3,
      fill: '#CC4400',
      opacity: 0.4
    }" />

    <!-- ========== PALLET (se ocupado) ========== -->
    <template v-if="props.ocupado">
      <!-- Corpo Principal do Pallet -->
      <v-rect :config="{
        x: vigaWidth + marginPallet,
        y: vigaLaranja + marginPallet + 10,
        width: props.width - (vigaWidth * 2) - (marginPallet * 2),
        height: props.height - (vigaLaranja * 2) - (marginPallet * 2) - alturaPezinho,
        fill: corPallet,
        stroke: 'black',
        strokeWidth: 2
      }" />

      <!-- Base do Pallet (parte marrom mais escura) -->
      <v-rect :config="{
        x: vigaWidth + marginPallet,
        y: props.height - vigaLaranja - marginPallet - alturaPezinho + 7,
        width: props.width - (vigaWidth * 2) - (marginPallet * 2),
        height: 3,
        fill: '#D4AA73',
        stroke: 'black',
        strokeWidth: 1
      }" />

      <!-- ========== PEZINHOS DO PALLET ========== -->
      <template v-if="props.width > 100">
        <!-- Pezinho Esquerdo -->
        <v-rect :config="{
          x: vigaWidth + marginPallet + 5,
          y: props.height - vigaLaranja - marginPallet - alturaPezinho + 10,
          width: larguraPezinho,
          height: alturaPezinho,
          fill: marromPezinho,
          stroke: 'black',
          strokeWidth: 1.5
        }" />

        <!-- Pezinho Direito -->
        <v-rect :config="{
          x: props.width - vigaWidth - marginPallet - larguraPezinho - 5,
          y: props.height - vigaLaranja - marginPallet - alturaPezinho + 10,
          width: larguraPezinho,
          height: alturaPezinho,
          fill: marromPezinho,
          stroke: 'black',
          strokeWidth: 1.5
        }" />
      </template>
    </template>

    <!-- ========== CÓDIGO DO APARTAMENTO ========== -->
    <v-text :config="{
      x: vigaWidth,
      y: props.height / 2 - 8,
      width: props.width - (vigaWidth * 2),
      text: props.codigo,
      fontSize: 14,
      fontFamily: 'Arial',
      fontStyle: 'bold',
      fill: 'black',
      align: 'center',
      verticalAlign: 'middle'
    }" />
  </v-group>
</template>
