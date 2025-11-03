<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import Konva from 'konva'
import { useWarehouseApi } from '../composables/useWarehouseApi'
import { useNavegacaoStore } from '../stores/navegacaoStore'

// Interfaces para dados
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

const props = defineProps<{
  depositoId: string
  ruaId: string
  ruaNome: string
  predios: PredioRua[]
}>()

// Composables
const warehouseApi = useWarehouseApi()
const router = useRouter()
const navegacaoStore = useNavegacaoStore()

// Referencias e estados
const stageRef = ref<any>(null)
const containerRef = ref<HTMLElement | null>(null)
const carregandoAndares = ref(false)
const containerWidth = ref(1200) // Largura inicial padrão

// Dados dos andares por prédio (agora vindos da API)
const andaresPorPredio = ref<Map<string, AndarPredio[]>>(new Map())

// Configurações base (valores já ajustados para 80% do tamanho original)
const CONFIG = {
  LARGURA_APARTAMENTO: 136,  // 170 * 0.8 = 136 (largura com zoom 80%)
  ALTURA_APARTAMENTO: 128,   // 160 * 0.8 = 128 (altura com zoom 80%)
  ESPACAMENTO_BASE: 16,      // 20 * 0.8 = 16 (espaçamento com zoom 80%)
  ALTURA_MIN_STAGE: 600,
  CORES: {
    APARTAMENTO_OCUPADO: '#D7CCC8',
    APARTAMENTO_VAZIO: '#F5F5F5',
    BORDA_PREDIO: '#1976D2',
    BORDA_ANDAR: '#FF6F00',
    TEXTO: '#424242'
  }
}

// Dimensões calculadas com valores fixos para porta-pallet
const dimensoes = computed<DimensoesCanvas>(() => {
  const numeroPredios = props.predios.length || 1
  const espacamento = CONFIG.ESPACAMENTO_BASE

  // Largura fixa do apartamento (porta-pallet)
  const larguraPredio = CONFIG.LARGURA_APARTAMENTO

  // Calcular largura baseada nos prédios + espaçamento generoso
  const larguraPredios = (larguraPredio * numeroPredios) + (espacamento * (numeroPredios + 1))

  // Usar a largura do container (responsiva ao zoom e tamanho da janela)
  // A rua ocupará 100% da largura disponível, sem criar scroll horizontal
  const stageWidth = containerWidth.value

  // Altura baseada EXATAMENTE no maior prédio + rua + margens
  const maiorAltura = Math.max(...props.predios.map(p => p.totalAndares), 1)
  const alturaRua = 80 // Altura da faixa da rua (DOBRO: 40 * 2 = 80)
  const margemInferior = 8 // Margem inferior (10 * 0.8 = 8)
  const margemSuperior = 16 // Pequena margem no topo (20 * 0.8 = 16)

  // Altura = andares + rua + margens (SEM espaço vazio extra)
  const alturaStage = (maiorAltura * CONFIG.ALTURA_APARTAMENTO) + alturaRua + margemInferior + margemSuperior

  return {
    larguraPredio,
    alturaApartamento: CONFIG.ALTURA_APARTAMENTO,
    espacamentoPredios: espacamento,
    stageWidth,
    stageHeight: alturaStage
  }
})

// Carregar dados reais dos andares via API
const carregarAndaresPredios = async () => {
  if (!props.predios || props.predios.length === 0) {
    return
  }

  carregandoAndares.value = true

  try {
    // Buscar dados reais de cada prédio via API
    const novoMap = new Map<string, AndarPredio[]>()

    for (const predio of props.predios) {
      try {
        // Se é um prédio de demo, criar dados simulados
        if (predio.id.startsWith('demo-')) {
          const andaresFallback: AndarPredio[] = []
          for (let andar = 1; andar <= predio.totalAndares; andar++) {
            // Criar 1 apartamento por andar para demo
            andaresFallback.push({
              id: `${predio.id}-andar-${andar}`,
              numero: andar,
              apartamentos: [{
                id: `${predio.id}-apt-${andar}`,
                nome: `${predio.nome}-${andar}`,
                ocupado: Math.random() > 0.3 // 70% ocupado
              }]
            })
          }
          novoMap.set(predio.id, andaresFallback)
          continue
        }

        // Buscar estrutura completa filtrando por prédio específico
        const dadosPredio = await warehouseApi.buscarDadosPredio(
          Number(props.depositoId),
          Number(predio.id)
        )

        // Converter dados da API para formato do componente
        const andares: AndarPredio[] = dadosPredio.andares.map(andar => {
          // Mapear TODOS os apartamentos do andar
          const apartamentos: ApartamentoRua[] = andar.apartamentos && andar.apartamentos.length > 0
            ? andar.apartamentos.map(apt => ({
                id: apt.id.toString(),
                nome: apt.nome,
                ocupado: true // Se existe na API, está ocupado
              }))
            : [] // Andar vazio

          return {
            id: `${predio.id}-andar-${andar.numero}`,
            numero: andar.numero,
            apartamentos
          }
        })

        novoMap.set(predio.id, andares)

      } catch (error) {

        // Fallback: criar estrutura mínima baseada no totalAndares
        const andaresFallback: AndarPredio[] = []
        for (let andar = 1; andar <= predio.totalAndares; andar++) {
          andaresFallback.push({
            id: `${predio.id}-andar-${andar}`,
            numero: andar,
            apartamentos: [] // Andar vazio em caso de erro
          })
        }
        novoMap.set(predio.id, andaresFallback)
      }
    }

    andaresPorPredio.value = novoMap

  } catch (error) {
  } finally {
    carregandoAndares.value = false
  }
}

// Calcular posição X do prédio (centralizado no stage)
const calcularPosicaoPredio = (posicaoNaRua: number): number => {
  const numeroPredios = props.predios.length || 1
  const espacamento = dimensoes.value.espacamentoPredios
  const larguraPredio = dimensoes.value.larguraPredio

  // Calcular largura total ocupada pelos prédios
  const larguraTotalPredios = (larguraPredio * numeroPredios) + (espacamento * (numeroPredios + 1))

  // Calcular margem esquerda para centralizar os prédios
  const margemEsquerda = (dimensoes.value.stageWidth - larguraTotalPredios) / 2

  // Posição X do prédio = margem + espaçamentos anteriores + largura dos prédios anteriores
  return margemEsquerda + (posicaoNaRua - 1) * (larguraPredio + espacamento) + espacamento
}

// Calcular posição Y do apartamento (primeiro andar na parte inferior)
const calcularPosicaoApartamento = (numeroAndar: number, totalAndares: number): number => {
  const alturaRua = 40 // Usar altura original para posicionar apartamentos (não subir)
  const margemInferior = 8 // Margem inferior (ajustado para 80%)
  const margemSuperior = 16 // Margem superior (ajustado para 80%)

  // Posição Y do primeiro andar (logo acima da rua)
  const yPrimeiroAndar = dimensoes.value.stageHeight - alturaRua - margemInferior - dimensoes.value.alturaApartamento

  // Inverter ordem: andar 1 embaixo, andares maiores em cima
  return yPrimeiroAndar - ((numeroAndar - 1) * dimensoes.value.alturaApartamento)
}

// Renderizar canvas quando dados estiverem prontos
const renderizarCanvas = async () => {
  await nextTick()

  if (!stageRef.value || carregandoAndares.value) return

  const stage = stageRef.value.getNode()
  stage.destroyChildren()

  // Layer principal
  const layer = new Konva.Layer()

  // Renderizar faixa da rua no fundo (antes dos prédios)
  const alturaRua = 80 // DOBRO da altura original (40 * 2 = 80)
  const yRua = dimensoes.value.stageHeight - alturaRua - 8 // 8px de margem inferior (10 * 0.8)

  // Fundo da rua (cinza médio - mesma cor do VisualPlantaKonva)
  const fundoRua = new Konva.Rect({
    x: 0,
    y: yRua,
    width: dimensoes.value.stageWidth,
    height: alturaRua,
    fill: '#BDBDBD', // Cinza médio (cor das ruas no visualizar depósito)
    stroke: '#757575',
    strokeWidth: 1.6 // 2 * 0.8 = 1.6
  })
  layer.add(fundoRua)

  // Texto do nome da rua centralizado
  const textoRua = new Konva.Text({
    x: 0,
    y: yRua + (alturaRua / 2) - 6.4, // 8 * 0.8 = 6.4
    width: dimensoes.value.stageWidth,
    text: props.ruaNome,
    fontSize: 13, // 16 * 0.8 = 12.8
    fontFamily: 'Arial',
    fill: '#424242',
    align: 'center',
    fontStyle: 'bold'
  })
  layer.add(textoRua)

  // Renderizar cada prédio
  props.predios.forEach(predio => {
    const andares = andaresPorPredio.value.get(predio.id) || []
    renderizarPredio(layer, predio, andares)
  })

  stage.add(layer)
  layer.draw()

  // Após renderizar, fazer scroll para baixo (mostrar a parte inferior primeiro)
  await nextTick()
  scrollParaBaixo()
}

// Renderizar um prédio específico
const renderizarPredio = (layer: any, predio: PredioRua, andares: AndarPredio[]) => {
  const xPredio = calcularPosicaoPredio(predio.posicaoNaRua)

  // Calcular posição base do prédio (parte inferior)
  const alturaTotal = predio.totalAndares * dimensoes.value.alturaApartamento
  const margemInferior = 16 // Ajustado para 80%
  const alturaRua = 40 // Usar altura original para posicionar prédios (não subir)
  const yBasePredio = dimensoes.value.stageHeight - alturaTotal - margemInferior - alturaRua

  // Container do prédio
  const grupoPredio = new Konva.Group({
    x: xPredio,
    y: 0,
    predioId: predio.id // Armazenar ID do prédio no grupo
  })

  // Fundo do prédio REMOVIDO - deixar a rua aparecer através dos porta-pallets vazios

  // Título do prédio (acima do prédio)
  const tituloPredio = new Konva.Text({
    x: 0,
    y: yBasePredio - 20, // 25 * 0.8 = 20
    width: dimensoes.value.larguraPredio,
    text: predio.nome,
    fontSize: 11, // 14 * 0.8 = 11.2
    fontFamily: 'Arial',
    fill: CONFIG.CORES.TEXTO,
    align: 'center',
    fontStyle: 'bold'
  })

  grupoPredio.add(tituloPredio)

  // Renderizar apartamentos por andar
  andares.forEach(andar => {
    renderizarApartamento(grupoPredio, andar, predio.totalAndares)
  })

  // Clique no prédio navega para VisualizadorPredio
  grupoPredio.on('click', () => {
    navegacaoStore.navegarParaPredio(predio.id, predio.nome, router)
  })

  grupoPredio.on('mouseenter', () => {
    document.body.style.cursor = 'pointer'
    // Hover removido - sem fundo para dar opacidade
  })

  grupoPredio.on('mouseleave', () => {
    document.body.style.cursor = 'default'
    // Hover removido - sem fundo para resetar
  })

  layer.add(grupoPredio)
}

// ========== FUNÇÃO PORTA-PALLET 3D ==========
// Criar porta-pallet 3D idêntico ao PortaPalletKonva.vue usando Konva puro
const criarPortaPallet3D = (x: number, y: number, ocupado: boolean, codigo: string, numeroAndar: number): Konva.Group => {
  const grupo = new Konva.Group({ x, y })

  // Constantes de design ajustadas para 80% (170 * 0.8 = 136, 160 * 0.8 = 128)
  const width = CONFIG.LARGURA_APARTAMENTO  // 136
  const height = CONFIG.ALTURA_APARTAMENTO  // 128
  const vigaWidth = 14.4    // 18 * 0.8
  const vigaLaranja = 10.4  // 13 * 0.8
  const conectorSize = 14.4 // 18 * 0.8
  const marginPallet = 8    // 10 * 0.8
  const alturaPezinho = 6.4 // 8 * 0.8
  const larguraPezinho = 14.4 // 18 * 0.8
  const numFuros = 7
  const espacamentoFuros = 11.2 // 14 * 0.8
  const raioFuro = 1.6      // 2 * 0.8

  // Cores
  const azulViga = '#0066FF'
  const laranjaViga = '#FF6600'
  const bege = '#F4DDB3'
  const marromPezinho = '#D4AA73'

 

  // Vigas verticais azuis
  grupo.add(new Konva.Rect({
    x: 0, y: 0,
    width: vigaWidth, height,
    fill: azulViga,
    stroke: 'black',
    strokeWidth: 1.6 // 2 * 0.8
  }))
  grupo.add(new Konva.Rect({
    x: width - vigaWidth, y: 0,
    width: vigaWidth, height,
    fill: azulViga,
    stroke: 'black',
    strokeWidth: 1.6 // 2 * 0.8
  }))

  // Furos nas vigas azuis
  for (let n = 1; n <= numFuros; n++) {
    // Esquerda
    grupo.add(new Konva.Circle({
      x: vigaWidth / 2,
      y: vigaLaranja + 8 + (n * espacamentoFuros), // 10 * 0.8 = 8
      radius: raioFuro,
      fill: 'white',
      stroke: 'black',
      strokeWidth: 0.4 // 0.5 * 0.8
    }))
    // Direita
    grupo.add(new Konva.Circle({
      x: width - (vigaWidth / 2),
      y: vigaLaranja + 8 + (n * espacamentoFuros), // 10 * 0.8 = 8
      radius: raioFuro,
      fill: 'white',
      stroke: 'black',
      strokeWidth: 0.4 // 0.5 * 0.8
    }))
  }

  // Conectores de canto laranjas (renderizar primeiro para z-order)
  grupo.add(new Konva.Rect({ x: 0, y: 0, width: conectorSize, height: conectorSize + 4.8, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 })) // 6*0.8=4.8, 2*0.8=1.6
  grupo.add(new Konva.Rect({ x: width - conectorSize, y: 0, width: conectorSize, height: conectorSize + 4.8, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 }))
  grupo.add(new Konva.Rect({ x: 0, y: height - conectorSize - 4.8, width: conectorSize, height: conectorSize + 4.8, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 }))
  grupo.add(new Konva.Rect({ x: width - conectorSize, y: height - conectorSize - 4.8, width: conectorSize, height: conectorSize + 4.8, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 }))

  // Viga superior laranja (com efeito 3D)
  grupo.add(new Konva.Rect({ x: vigaWidth, y: 3.2, width: width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 })) // 4*0.8=3.2
  grupo.add(new Konva.Rect({ x: vigaWidth + 1.6, y: 4.8, width: width - (vigaWidth * 2) - 3.2, height: 2.4, fill: '#FF8833', opacity: 0.6 })) // ajustado * 0.8
  grupo.add(new Konva.Rect({ x: vigaWidth + 1.6, y: vigaLaranja + 0.8, width: width - (vigaWidth * 2) - 3.2, height: 2.4, fill: '#CC4400', opacity: 0.4 }))

  // Viga inferior laranja (com efeito 3D) - APENAS SE NÃO FOR ANDAR 1 (térreo)
  if (numeroAndar > 1) {
    grupo.add(new Konva.Rect({ x: vigaWidth, y: height - vigaLaranja - 3.2, width: width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 1.6 })) // 4*0.8=3.2
    grupo.add(new Konva.Rect({ x: vigaWidth + 1.6, y: height - vigaLaranja - 0.8, width: width - (vigaWidth * 2) - 3.2, height: 2.4, fill: '#FF8833', opacity: 0.6 }))
    grupo.add(new Konva.Rect({ x: vigaWidth + 1.6, y: height - 8, width: width - (vigaWidth * 2) - 3.2, height: 2.4, fill: '#CC4400', opacity: 0.4 })) // 10*0.8=8
  }

  // Pallet (se ocupado)
  if (ocupado) {
    // Corpo principal do pallet
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet,
      y: vigaLaranja + marginPallet,
      width: width - (vigaWidth * 2) - (marginPallet * 2),
      height: height - (vigaLaranja * 2) - (marginPallet * 2) - alturaPezinho + 4, // 5*0.8=4
      fill: bege,
      stroke: 'black',
      strokeWidth: 1.6 // 2*0.8
    }))

    // Base do pallet
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet,
      y: height - vigaLaranja - marginPallet - alturaPezinho - 2.4 + 4, // 3*0.8=2.4, 5*0.8=4
      width: width - (vigaWidth * 2) - (marginPallet * 2),
      height: 2.4, // 3*0.8
      fill: '#D4AA73',
      stroke: 'black',
      strokeWidth: 0.8 // 1*0.8
    }))

    // Pezinhos
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet + 4, // 5*0.8=4
      y: height - vigaLaranja - marginPallet - alturaPezinho + 4,
      width: larguraPezinho,
      height: alturaPezinho,
      fill: marromPezinho,
      stroke: 'black',
      strokeWidth: 1.2 // 1.5*0.8=1.2
    }))
    grupo.add(new Konva.Rect({
      x: width - vigaWidth - marginPallet - larguraPezinho - 4, // 5*0.8=4
      y: height - vigaLaranja - marginPallet - alturaPezinho + 4,
      width: larguraPezinho,
      height: alturaPezinho,
      fill: marromPezinho,
      stroke: 'black',
      strokeWidth: 1.2 // 1.5*0.8=1.2
    }))
  }

  // Texto do código
  grupo.add(new Konva.Text({
    x: vigaWidth,
    y: height / 2 - 8, // 10 * 0.8 = 8
    width: width - (vigaWidth * 2),
    text: codigo,
    fontSize: 11, // 14 * 0.8 = 11.2
    fontFamily: 'Arial, sans-serif',
    fontStyle: 'bold',
    fill: 'black',
    align: 'center',
    verticalAlign: 'middle'
  }))

  return grupo
}

// Renderizar apartamentos de um andar usando porta-pallet 3D
const renderizarApartamento = (grupoPredio: any, andar: AndarPredio, totalAndares: number) => {
  const yApartamento = calcularPosicaoApartamento(andar.numero, totalAndares)
  const predioId = grupoPredio.attrs.predioId || ''

  // Se o andar NÃO tem apartamentos, renderizar estrutura vazia (porta-pallet vazio)
  if (andar.apartamentos.length === 0) {
    // Renderizar 1 porta-pallet vazio (sem caixa, só estrutura)
    const grupoPallet = criarPortaPallet3D(0, yApartamento, false, '', andar.numero)
    grupoPredio.add(grupoPallet)
    return
  }

  // Renderizar TODOS os apartamentos do andar (lado a lado)
  andar.apartamentos.forEach((apartamento, index) => {
    // Calcular posição X do apartamento (lado a lado, sem espaçamento)
    const xApartamento = index * CONFIG.LARGURA_APARTAMENTO

    // Criar porta-pallet 3D (passa número do andar para controlar viga inferior)
    const grupoPallet = criarPortaPallet3D(xApartamento, yApartamento, apartamento.ocupado, apartamento.nome, andar.numero)

    // Adicionar eventos de interação ao grupo do pallet
    grupoPallet.on('click', (e: any) => {
      e.cancelBubble = true // Evitar clique no prédio

      // Navegar para visualizar prédio com o apartamento selecionado
      router.push({
        name: 'VisualizacaoPredio',
        params: {
          depositoId: props.depositoId,
          predioId: predioId
        },
        query: {
          apartamentoId: apartamento.id
        }
      })
    })

    grupoPallet.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      // Adicionar efeito de hover (borda verde)
      grupoPallet.opacity(0.9)
      grupoPredio.getLayer().draw()
    })

    grupoPallet.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      grupoPallet.opacity(1)
      grupoPredio.getLayer().draw()
    })

    grupoPredio.add(grupoPallet)
  })
}

// Watch para recarregar quando props.predios mudarem
watch(() => props.predios, async (novosPredios) => {
  if (novosPredios && novosPredios.length > 0) {
    await carregarAndaresPredios()
    await renderizarCanvas()
  }
}, { immediate: true })

// Atualizar largura do container
const atualizarLarguraContainer = () => {
  if (containerRef.value) {
    const canvasContainer = containerRef.value.querySelector('.canvas-container') as HTMLElement
    if (canvasContainer) {
      containerWidth.value = canvasContainer.clientWidth
    }
  }
}

// ResizeObserver para detectar mudanças de tamanho (zoom, resize)
let resizeObserver: ResizeObserver | null = null

// Lifecycle
onMounted(async () => {
  if (props.predios && props.predios.length > 0) {
    // Atualizar largura inicial
    await nextTick()
    atualizarLarguraContainer()

    await carregarAndaresPredios()
    await renderizarCanvas()

    // Observar mudanças de tamanho do container
    if (containerRef.value) {
      const canvasContainer = containerRef.value.querySelector('.canvas-container') as HTMLElement
      if (canvasContainer) {
        resizeObserver = new ResizeObserver(() => {
          atualizarLarguraContainer()
          renderizarCanvas()
        })
        resizeObserver.observe(canvasContainer)
      }
    }
  }
})

onUnmounted(() => {
  // Limpar ResizeObserver
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})

// Rerender quando dimensões mudarem
const handleResize = async () => {
  await nextTick()
  await renderizarCanvas()
}

// Observar mudanças nos prédios
const watchPredios = async () => {
  await carregarAndaresPredios()
  await renderizarCanvas()
}

// Função para fazer scroll automático para a parte de baixo
const scrollParaBaixo = () => {
  if (!containerRef.value) return

  // Encontrar o elemento .canvas-container dentro do containerRef
  const canvasContainer = containerRef.value.querySelector('.canvas-container') as HTMLElement

  if (canvasContainer) {
    // Fazer scroll para o final (parte de baixo)
    canvasContainer.scrollTop = canvasContainer.scrollHeight
  }
}

// Expor métodos e dados para componente pai (incluindo para HeatMapOverlayRua)
defineExpose({
  recarregar: watchPredios,
  redimensionar: handleResize,
  stageRef,
  dimensoes,
  andaresPorPredio
})
</script>

<template>
  <div class="vista-lateral-rua" ref="containerRef">
    <!-- Loading State -->
    <div v-if="carregandoAndares" class="loading-container">
      <v-progress-circular indeterminate size="32" color="primary" />
      <p class="mt-2 text-body-2 text-grey">Carregando andares dos prédios...</p>
    </div>

    <!-- Error State (se houver erro específico no carregamento dos andares) -->
    <div v-else-if="!carregandoAndares && andaresPorPredio.size === 0 && predios.length > 0" class="error-container">
      <v-icon color="warning" size="48" class="mb-3">mdi-alert-circle</v-icon>
      <p class="text-body-2 text-grey mb-3">
        Não foi possível carregar os dados dos andares
      </p>
      <v-btn
        color="warning"
        variant="outlined"
        size="small"
        prepend-icon="mdi-refresh"
        @click="carregarAndaresPredios"
      >
        Tentar Novamente
      </v-btn>
    </div>

    <!-- Canvas Principal -->
    <div v-else-if="!carregandoAndares" class="canvas-container">
      <v-stage
        ref="stageRef"
        :config="{
          width: dimensoes.stageWidth,
          height: dimensoes.stageHeight
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.vista-lateral-rua {
  width: 100%;
  height: 100%;
}

.canvas-container {
  width: 100%;
  max-height: calc(100vh - 250px); /* Altura máxima = tela - header - breadcrumb - margens */
  min-height: 400px; /* Altura mínima razoável */
  overflow: auto; /* Scroll vertical E horizontal quando necessário */
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  background: #f9f9f9;
  position: relative;
  display: flex;
  justify-content: center; /* Centralizar o canvas horizontalmente */
  align-items: flex-start;
}

.loading-container,
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px;
  color: #666;
}

/* Personalizar scrollbars para melhor UX */
.canvas-container::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

.canvas-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.canvas-container::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}

.canvas-container::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>