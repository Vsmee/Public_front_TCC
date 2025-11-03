<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import Konva from 'konva'
import { useAndarFicticio } from '../composables/useAndarFicticio'
import { useApartamentoFicticio } from '../composables/useApartamentoFicticio'

// Interfaces para dados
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

const props = defineProps<{
  predioId: string
  predioData: PredioGrid | null
  ruaNome?: string
  modoEdicao?: boolean
}>()

// Emits
const emit = defineEmits<{
  apartamentoClicado: [apartamento: ApartamentoGrid]
  predioClicado: []
  optimisticUpdate: [numeroAndar: number]
  confirmacao: [andarReal: any]
  erro: [andarTemp: any]
  apartamentoFicticioClicado: [andarNumero: number, andarId: number | null]
  apartamentoExclusaoClicado: [apartamento: ApartamentoGrid]
  andarExclusaoClicado: [numeroAndar: number, andarId: number | null]
}>()

// Composable para andar fictício
const { calcularProximoNumeroAndar, criarAndarComOptimisticUpdate, renderizarAndarFicticio } = useAndarFicticio()

// Composable para apartamento fictício
const { renderizarApartamentoFicticio } = useApartamentoFicticio()

// Referencias e estados
const stageRef = ref<any>(null)
const containerRef = ref<HTMLElement | null>(null)
const carregandoGrid = ref(false)
const containerWidth = ref(800) // Largura inicial padrão

// Configurações base seguindo padrão VistaLateralRua (dimensões fixas do porta-pallet)
const CONFIG = {
  LARGURA_APARTAMENTO: 170,  // dimensão fixa do porta-pallet 3D
  ALTURA_APARTAMENTO: 160,   // dimensão fixa do porta-pallet 3D
  ESPACAMENTO_APARTAMENTOS: 0,
  ESPACAMENTO_BASE: 10,
  MIN_STAGE_WIDTH: 800,   // largura mínima
  MIN_STAGE_HEIGHT: 600,  // altura mínima
  MARGEM: 40,        // margem maior para centralização
  CORES: {
    APARTAMENTO_OCUPADO: '#D7CCC8',    // mesmas cores do VistaLateralRua
    APARTAMENTO_VAZIO: '#F5F5F5',
    BORDA_PREDIO: '#1976D2',           // azul para borda do prédio
    BORDA_ANDAR: '#FF6F00',            // laranja para separadores de andar
    TEXTO: '#424242'
  }
}

// Dimensões calculadas responsivamente baseadas no prédio
const dimensoes = computed<DimensoesCanvas>(() => {
  const predioData = props.predioData
  if (!predioData) {
    return {
      larguraApartamento: CONFIG.LARGURA_APARTAMENTO,
      alturaApartamento: CONFIG.ALTURA_APARTAMENTO,
      espacamento: CONFIG.ESPACAMENTO_APARTAMENTOS,
      stageWidth: CONFIG.MIN_STAGE_WIDTH,
      stageHeight: CONFIG.MIN_STAGE_HEIGHT,
      contentWidth: CONFIG.MIN_STAGE_WIDTH,
      contentHeight: CONFIG.MIN_STAGE_HEIGHT
    }
  }

  const larguraApartamento = CONFIG.LARGURA_APARTAMENTO
  const alturaApartamento = CONFIG.ALTURA_APARTAMENTO

  // Para prédio vazio, usar 1 apartamento de largura por padrão
  const apartamentosPorAndarVisual = predioData.totalAndares === 0 ? 1 : predioData.apartamentosPorAndar

  // Calcular largura total do prédio (apartamentos lado a lado)
  const larguraPredio = (apartamentosPorAndarVisual * larguraApartamento) +
                       ((apartamentosPorAndarVisual - 1) * CONFIG.ESPACAMENTO_APARTAMENTOS)

  // Calcular altura total do prédio (andares empilhados)
  // - Prédio vazio: sempre mostrar 1 andar (fictício)
  // - Prédio com andares + modo edição: adicionar espaço para andar fictício
  const totalAndaresVisuais = predioData.totalAndares === 0
    ? 1
    : (props.modoEdicao ? predioData.totalAndares + 1 : predioData.totalAndares)
  const alturaPredio = totalAndaresVisuais * alturaApartamento

  // Usar a largura do container (responsiva ao zoom e tamanho da janela)
  // A rua ocupará 100% da largura disponível, sem criar scroll horizontal
  const stageWidth = containerWidth.value

  // Calcular altura do stage considerando:
  // - altura do prédio
  // - 30px para título acima do prédio
  // - altura da rua fixa de 70px (se tiver nome da rua)
  // - 10px de margem inferior da rua
  const alturaRua = props.ruaNome ? 70 : 0
  const espacoTitulo = 30
  const margemInferiorRua = 10

  const stageHeight = Math.max(
    alturaPredio + espacoTitulo + alturaRua + margemInferiorRua + 20, // 20px de margem entre prédio e rua
    CONFIG.MIN_STAGE_HEIGHT
  )

  return {
    larguraApartamento,
    alturaApartamento,
    espacamento: CONFIG.ESPACAMENTO_APARTAMENTOS,
    stageWidth,
    stageHeight,
    contentWidth: stageWidth,
    contentHeight: stageHeight
  }
})

// Detectar andares vazios (que não têm apartamentos REAIS da API)
const detectarAndaresVazios = computed(() => {
  if (!props.predioData || !props.modoEdicao) return []

  const andares: number[] = []
  const predioData = props.predioData

  // Para cada andar existente, verificar se tem apartamentos REAIS (não fictícios)
  for (let andar = 1; andar <= predioData.totalAndares; andar++) {
    // Apartamentos reais têm IDs numéricos (da API), não strings com formato "predioId-andar-posicao"
    const temApartamentosReais = predioData.apartamentos.some(
      apt => apt.andar === andar && !apt.id.includes('-')
    )
    if (!temApartamentosReais) {
      andares.push(andar)
    }
  }

  return andares
})

// Calcular posição X do apartamento dentro do prédio
const calcularPosicaoXApartamento = (posicao: number): number => {
  return (posicao - 1) * (dimensoes.value.larguraApartamento + dimensoes.value.espacamento)
}

// Calcular posição Y do apartamento (andar 1 embaixo, andares maiores em cima)
const calcularPosicaoYApartamento = (andar: number, totalAndares: number): number => {
  const alturaTotal = totalAndares * dimensoes.value.alturaApartamento
  const margemInferior = -30 // Negativo para baixar o prédio 30px
  const alturaRua = props.ruaNome ? 70 : 0 // Altura da rua aumentada
  const yBase = dimensoes.value.stageHeight - alturaTotal - margemInferior - alturaRua

  // LÓGICA CORRETA: API retorna número do andar (1, 2, 3, 4...)
  // Andar 1 deve ficar na PARTE INFERIOR (maior Y)
  // Andar maior deve ficar na PARTE SUPERIOR (menor Y)

  // Para andar 1 ficar embaixo: usar (andar - 1) invertido
  // Andar 1: yBase + (4-1)*altura = posição mais baixa
  // Andar 4: yBase + (4-4)*altura = posição mais alta
  const offset = (totalAndares - andar) * dimensoes.value.alturaApartamento
  const yCalculado = yBase + offset


  return yCalculado
}

// Renderizar canvas do grid do prédio
const renderizarCanvas = async () => {
  await nextTick()

  if (!stageRef.value || !props.predioData || carregandoGrid.value) return

  const stage = stageRef.value.getNode()
  stage.destroyChildren()

  // Layer principal
  const layer = new Konva.Layer()

  // Renderizar faixa da rua no fundo (se tiver nome da rua)
  if (props.ruaNome) {
    const alturaRua = 70 // Aumentada de 50px para 70px
    const yRua = dimensoes.value.stageHeight - alturaRua - 10 // 10px de margem inferior

    // Fundo da rua (cinza médio - mesma cor do VisualPlantaKonva)
    const fundoRua = new Konva.Rect({
      x: 0,
      y: yRua + 10,
      width: dimensoes.value.stageWidth,
      height: alturaRua,
      fill: '#BDBDBD', // Cinza médio (cor das ruas no visualizar depósito)
      stroke: '#757575',
      strokeWidth: 2
    })
    layer.add(fundoRua)

    // Texto do nome da rua centralizado
    const textoRua = new Konva.Text({
      x: 0,
      y: yRua + (alturaRua / 2) - 8 + 20, // Baixado 20px
      width: dimensoes.value.stageWidth,
      text: props.ruaNome,
      fontSize: 16,
      fontFamily: 'Arial',
      fill: '#424242',
      align: 'center',
      fontStyle: 'bold'
    })
    layer.add(textoRua)
  }

  // Renderizar grid de apartamentos
  renderizarGridApartamentos(layer)

  stage.add(layer)
  layer.draw()

  // Após renderizar, fazer scroll para baixo (mostrar a parte inferior primeiro)
  await nextTick()
  scrollParaBaixo()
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

// Renderizar prédio único seguindo padrão VistaLateralRua
const renderizarGridApartamentos = (layer: any) => {
  const predioData = props.predioData
  if (!predioData) return

  // Renderizar estrutura do prédio (igual ao VistaLateralRua)
  renderizarEstruturaPredio(layer, predioData)

  // Renderizar cada apartamento
  predioData.apartamentos.forEach(apartamento => {
    renderizarApartamento(layer, apartamento, predioData.totalAndares)
  })

  // Renderizar andar fictício:
  // - Sempre mostrar em prédios vazios (totalAndares === 0)
  // - Mostrar em prédios com andares se estiver em modo edição
  if (predioData.totalAndares === 0 || props.modoEdicao) {
    renderizarAndarFicticioNoPredio(layer, predioData)
  }

  // Renderizar ícones "+" em andares vazios (somente em modo edição)
  if (props.modoEdicao && detectarAndaresVazios.value.length > 0) {
    renderizarIconesApartamentosFicticios(layer, predioData)
  }
}

// Renderizar ícones "+" e "-" em andares vazios (modo edição)
const renderizarIconesApartamentosFicticios = (layer: any, predioData: PredioGrid) => {
  const andaresVazios = detectarAndaresVazios.value
  if (andaresVazios.length === 0) return

  const larguraTotal = predioData.apartamentosPorAndar * dimensoes.value.larguraApartamento +
                      (predioData.apartamentosPorAndar - 1) * dimensoes.value.espacamento
  const xBasePredio = (dimensoes.value.stageWidth - larguraTotal) / 2

  andaresVazios.forEach(numeroAndar => {
    const yAndar = calcularPosicaoYApartamento(numeroAndar, predioData.totalAndares)

    // Renderizar porta-pallet 3D vazio (ocupado = false) para cada posição do andar
    for (let posicao = 1; posicao <= predioData.apartamentosPorAndar; posicao++) {
      const xApt = xBasePredio + calcularPosicaoXApartamento(posicao)
      const palletVazio = criarPortaPallet3D(xApt, yAndar, false, '', numeroAndar) // passa numeroAndar
      layer.add(palletVazio)
    }

    // ÁREA DE EXCLUSÃO (Lado Esquerdo - 50%) - apenas se for andar real
    const areaExclusaoAndar = new Konva.Rect({
      x: xBasePredio,
      y: yAndar,
      width: larguraTotal / 2,
      height: dimensoes.value.alturaApartamento,
      fill: 'transparent'
    })

    // Ícone de exclusão (-) do andar - SEMPRE VISÍVEL em cinza
    const iconeExclusaoAndar = new Konva.Group({
      x: xBasePredio + (larguraTotal / 4),
      y: yAndar + (dimensoes.value.alturaApartamento / 2),
      visible: true // SEMPRE VISÍVEL
    })

    const circuloExclusaoAndar = new Konva.Circle({
      x: 0, y: 0,
      radius: 25,
      fill: '#9E9E9E', // Cinza por padrão
      opacity: 0.6
    })

    const linhaExclusaoAndar = new Konva.Line({
      points: [-15, 0, 15, 0],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    iconeExclusaoAndar.add(circuloExclusaoAndar)
    iconeExclusaoAndar.add(linhaExclusaoAndar)

    // Eventos da área de exclusão do andar
    areaExclusaoAndar.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaExclusaoAndar.fill('rgba(255, 0, 0, 0.2)')
      circuloExclusaoAndar.fill('#F44336') // Vermelho no hover
      circuloExclusaoAndar.opacity(0.9)
      layer.draw()
    })

    areaExclusaoAndar.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaExclusaoAndar.fill('transparent')
      circuloExclusaoAndar.fill('#9E9E9E') // Volta ao cinza
      circuloExclusaoAndar.opacity(0.6)
      layer.draw()
    })

    areaExclusaoAndar.on('click', (e: any) => {
      e.cancelBubble = true
      emit('andarExclusaoClicado', numeroAndar, null)
    })

    // Adicionar eventos ao ícone também
    iconeExclusaoAndar.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaExclusaoAndar.fill('rgba(255, 0, 0, 0.2)')
      circuloExclusaoAndar.fill('#F44336')
      circuloExclusaoAndar.opacity(0.9)
      layer.draw()
    })

    iconeExclusaoAndar.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaExclusaoAndar.fill('transparent')
      circuloExclusaoAndar.fill('#9E9E9E')
      circuloExclusaoAndar.opacity(0.6)
      layer.draw()
    })

    iconeExclusaoAndar.on('click', (e: any) => {
      e.cancelBubble = true
      emit('andarExclusaoClicado', numeroAndar, null)
    })

    layer.add(areaExclusaoAndar)
    layer.add(iconeExclusaoAndar)

    // ÁREA DE ADIÇÃO (Lado Direito - 50%)
    const areaAdicaoAndar = new Konva.Rect({
      x: xBasePredio + (larguraTotal / 2),
      y: yAndar,
      width: larguraTotal / 2,
      height: dimensoes.value.alturaApartamento,
      fill: 'transparent'
    })

    // Ícone de adição (+) do andar - SEMPRE VISÍVEL em cinza
    const iconeAdicaoAndar = new Konva.Group({
      x: xBasePredio + (larguraTotal / 2) + (larguraTotal / 4),
      y: yAndar + (dimensoes.value.alturaApartamento / 2),
      visible: true // SEMPRE VISÍVEL
    })

    const circuloAdicaoAndar = new Konva.Circle({
      x: 0, y: 0,
      radius: 25,
      fill: '#9E9E9E', // Cinza por padrão
      opacity: 0.6
    })

    const linhaVerticalAdicao = new Konva.Line({
      points: [0, -15, 0, 15],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    const linhaHorizontalAdicao = new Konva.Line({
      points: [-15, 0, 15, 0],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    iconeAdicaoAndar.add(circuloAdicaoAndar)
    iconeAdicaoAndar.add(linhaVerticalAdicao)
    iconeAdicaoAndar.add(linhaHorizontalAdicao)

    // Eventos da área de adição do andar
    areaAdicaoAndar.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaAdicaoAndar.fill('rgba(76, 175, 80, 0.2)')
      circuloAdicaoAndar.fill('#4CAF50') // Verde no hover
      circuloAdicaoAndar.opacity(0.9)
      layer.draw()
    })

    areaAdicaoAndar.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaAdicaoAndar.fill('transparent')
      circuloAdicaoAndar.fill('#9E9E9E') // Volta ao cinza
      circuloAdicaoAndar.opacity(0.6)
      layer.draw()
    })

    areaAdicaoAndar.on('click', (e: any) => {
      e.cancelBubble = true
      emit('apartamentoFicticioClicado', numeroAndar, null)
    })

    // Adicionar eventos ao ícone também
    iconeAdicaoAndar.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaAdicaoAndar.fill('rgba(76, 175, 80, 0.2)')
      circuloAdicaoAndar.fill('#4CAF50')
      circuloAdicaoAndar.opacity(0.9)
      layer.draw()
    })

    iconeAdicaoAndar.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaAdicaoAndar.fill('transparent')
      circuloAdicaoAndar.fill('#9E9E9E')
      circuloAdicaoAndar.opacity(0.6)
      layer.draw()
    })

    iconeAdicaoAndar.on('click', (e: any) => {
      e.cancelBubble = true
      emit('apartamentoFicticioClicado', numeroAndar, null)
    })

    layer.add(areaAdicaoAndar)
    layer.add(iconeAdicaoAndar)

  })
}

// Renderizar andar fictício no topo do prédio
const renderizarAndarFicticioNoPredio = (layer: any, predioData: PredioGrid) => {
  // Se prédio vazio, usar dimensões padrão; senão usar dimensões reais
  const totalAndaresVisuais = predioData.totalAndares === 0 ? 1 : predioData.totalAndares + 1
  const alturaTotal = totalAndaresVisuais * dimensoes.value.alturaApartamento

  // Para prédio vazio, usar largura padrão (1 apartamento)
  const apartamentosPorAndarVisual = predioData.totalAndares === 0 ? 1 : predioData.apartamentosPorAndar
  const larguraTotal = apartamentosPorAndarVisual * dimensoes.value.larguraApartamento +
                      (apartamentosPorAndarVisual - 1) * dimensoes.value.espacamento

  const margemInferior = -30 // Negativo para baixar o prédio 30px
  const alturaRua = props.ruaNome ? 70 : 0
  const yBasePredio = dimensoes.value.stageHeight - alturaTotal - margemInferior - alturaRua

  // Centralizar horizontalmente
  const xBasePredio = (dimensoes.value.stageWidth - larguraTotal) / 2

  // Próximo número de andar (topo do prédio)
  const proximoNumeroAndar = calcularProximoNumeroAndar(predioData.totalAndares)

  // Posição Y do andar fictício (no topo, usando lógica invertida)
  const yAndarFicticio = yBasePredio

  // Callback ao clicar no andar fictício com Optimistic Update
  const handleClickAndarFicticio = async () => {
    if (!props.modoEdicao && predioData.totalAndares !== 0) {
      return
    }


    // Usar Optimistic Update
    await criarAndarComOptimisticUpdate(
      Number(props.predioId),
      proximoNumeroAndar,
      {
        onOptimisticUpdate: (andarTemp) => {
          // Emitir evento para atualizar UI imediatamente
          emit('optimisticUpdate', proximoNumeroAndar)
        },
        onSuccess: (andarReal) => {
          // Emitir evento de confirmação COM OS DADOS DO ANDAR
          emit('confirmacao', andarReal)
        },
        onError: (andarTemp) => {
          // Emitir evento de erro para reverter
          emit('erro', andarTemp)
        }
      }
    )
  }

  // Renderizar andar fictício usando o composable
  renderizarAndarFicticio(
    layer,
    xBasePredio,
    yAndarFicticio,
    larguraTotal,
    dimensoes.value.alturaApartamento,
    handleClickAndarFicticio
  )
}

// Renderizar estrutura do prédio (fundo + bordas + título) - centralizado
const renderizarEstruturaPredio = (layer: any, predioData: PredioGrid) => {
  // Se prédio vazio, não renderizar estrutura (apenas andar fictício será mostrado)
  if (predioData.totalAndares === 0) {
    return
  }

  // Calcular altura total INCLUINDO andar fictício se estiver em modo edição
  const totalAndaresVisuais = props.modoEdicao ? predioData.totalAndares + 1 : predioData.totalAndares
  const alturaTotal = totalAndaresVisuais * dimensoes.value.alturaApartamento

  const larguraTotal = predioData.apartamentosPorAndar * dimensoes.value.larguraApartamento +
                      (predioData.apartamentosPorAndar - 1) * dimensoes.value.espacamento

  const margemInferior = -30 // Negativo para baixar o prédio 30px
  const alturaRua = props.ruaNome ? 70 : 0 // Altura da rua aumentada
  const yBasePredio = dimensoes.value.stageHeight - alturaTotal - margemInferior - alturaRua

  // Centralizar horizontalmente
  const xBasePredio = (dimensoes.value.stageWidth - larguraTotal) / 2

  // Título do prédio (acima do prédio)
  const tituloPredio = new Konva.Text({
    x: xBasePredio,
    y: yBasePredio - 25,
    width: larguraTotal,
    text: predioData.nome,
    fontSize: 14,
    fontFamily: 'Arial',
    fill: CONFIG.CORES.TEXTO,
    align: 'center',
    fontStyle: 'bold'
  })

  // Adicionar evento de clique no título para navegar ao prédio
  tituloPredio.on('click', () => {
    emit('predioClicado')
  })

  tituloPredio.on('mouseenter', () => {
    document.body.style.cursor = 'pointer'
  })

  tituloPredio.on('mouseleave', () => {
    document.body.style.cursor = 'default'
  })

  layer.add(tituloPredio)
}

// ========== FUNÇÃO PORTA-PALLET 3D ==========
// Criar porta-pallet 3D idêntico ao PortaPalletKonva.vue usando Konva puro
const criarPortaPallet3D = (x: number, y: number, ocupado: boolean, codigo: string, numeroAndar: number): Konva.Group => {
  const grupo = new Konva.Group({ x, y })

  // Constantes de design (iguais ao PortaPalletKonva.vue)
  const width = 170
  const height = 160
  const vigaWidth = 18
  const vigaLaranja = 13
  const conectorSize = 18
  const marginPallet = 10
  const alturaPezinho = 8
  const larguraPezinho = 18
  const numFuros = 7
  const espacamentoFuros = 14
  const raioFuro = 2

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
    strokeWidth: 2
  }))
  grupo.add(new Konva.Rect({
    x: width - vigaWidth, y: 0,
    width: vigaWidth, height,
    fill: azulViga,
    stroke: 'black',
    strokeWidth: 2
  }))

  // Furos nas vigas azuis
  for (let n = 1; n <= numFuros; n++) {
    // Esquerda
    grupo.add(new Konva.Circle({
      x: vigaWidth / 2,
      y: vigaLaranja + 10 + (n * espacamentoFuros),
      radius: raioFuro,
      fill: 'white',
      stroke: 'black',
      strokeWidth: 0.5
    }))
    // Direita
    grupo.add(new Konva.Circle({
      x: width - (vigaWidth / 2),
      y: vigaLaranja + 10 + (n * espacamentoFuros),
      radius: raioFuro,
      fill: 'white',
      stroke: 'black',
      strokeWidth: 0.5
    }))
  }

  // Conectores de canto laranjas (renderizar primeiro para z-order)
  grupo.add(new Konva.Rect({ x: 0, y: 0, width: conectorSize, height: conectorSize + 6, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))
  grupo.add(new Konva.Rect({ x: width - conectorSize, y: 0, width: conectorSize, height: conectorSize + 6, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))
  grupo.add(new Konva.Rect({ x: 0, y: height - conectorSize - 6, width: conectorSize, height: conectorSize + 6, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))
  grupo.add(new Konva.Rect({ x: width - conectorSize, y: height - conectorSize - 6, width: conectorSize, height: conectorSize + 6, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))

  // Viga superior laranja (com efeito 3D)
  grupo.add(new Konva.Rect({ x: vigaWidth, y: 4, width: width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))
  grupo.add(new Konva.Rect({ x: vigaWidth + 2, y: 6, width: width - (vigaWidth * 2) - 4, height: 3, fill: '#FF8833', opacity: 0.6 }))
  grupo.add(new Konva.Rect({ x: vigaWidth + 2, y: vigaLaranja + 1, width: width - (vigaWidth * 2) - 4, height: 3, fill: '#CC4400', opacity: 0.4 }))

  // Viga inferior laranja (com efeito 3D) - APENAS SE NÃO FOR ANDAR 1 (térreo)
  if (numeroAndar > 1) {
    grupo.add(new Konva.Rect({ x: vigaWidth, y: height - vigaLaranja + 5 -9, width: width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }))
    grupo.add(new Konva.Rect({ x: vigaWidth + 2, y: height - vigaLaranja + 7 - 9, width: width - (vigaWidth * 2) - 4, height: 3, fill: '#FF8833', opacity: 0.6 }))
    grupo.add(new Konva.Rect({ x: vigaWidth + 2, y: height - 3 - 9, width: width - (vigaWidth * 2) - 4, height: 3, fill: '#CC4400', opacity: 0.4 }))
  }

  // Pallet (se ocupado)
  if (ocupado) {
    // Corpo principal do pallet
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet,
      y: vigaLaranja + marginPallet,
      width: width - (vigaWidth * 2) - (marginPallet * 2),
      height: height - (vigaLaranja * 2) - (marginPallet * 2) - alturaPezinho + 5,
      fill: bege,
      stroke: 'black',
      strokeWidth: 2
    }))

    // Base do pallet
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet,
      y: height - vigaLaranja - marginPallet - alturaPezinho - 3 + 5,
      width: width - (vigaWidth * 2) - (marginPallet * 2),
      height: 3,
      fill: '#D4AA73',
      stroke: 'black',
      strokeWidth: 1
    }))

    // Pezinhos
    grupo.add(new Konva.Rect({
      x: vigaWidth + marginPallet + 5,
      y: height - vigaLaranja - marginPallet - alturaPezinho + 5,
      width: larguraPezinho,
      height: alturaPezinho,
      fill: marromPezinho,
      stroke: 'black',
      strokeWidth: 1.5
    }))
    grupo.add(new Konva.Rect({
      x: width - vigaWidth - marginPallet - larguraPezinho - 5,
      y: height - vigaLaranja - marginPallet - alturaPezinho + 5,
      width: larguraPezinho,
      height: alturaPezinho,
      fill: marromPezinho,
      stroke: 'black',
      strokeWidth: 1.5
    }))
  }

  // Texto do código
  grupo.add(new Konva.Text({
    x: vigaWidth,
    y: height / 2 - 10,
    width: width - (vigaWidth * 2),
    text: codigo,
    fontSize: 14,
    fontFamily: 'Arial, sans-serif',
    fontStyle: 'bold',
    fill: 'black',
    align: 'center',
    verticalAlign: 'middle'
  }))

  return grupo
}

// Renderizar apartamento individual usando porta-pallet 3D
const renderizarApartamento = (layer: any, apartamento: ApartamentoGrid, totalAndares: number) => {
  const alturaTotal = totalAndares * dimensoes.value.alturaApartamento
  const margemInferior = -30 // Negativo para baixar o prédio 30px
  const alturaRua = props.ruaNome ? 70 : 0
  const yBasePredio = dimensoes.value.stageHeight - alturaTotal - margemInferior - alturaRua

  // Calcular largura total e centralizar
  const predioData = props.predioData!
  const larguraTotal = predioData.apartamentosPorAndar * dimensoes.value.larguraApartamento +
                      (predioData.apartamentosPorAndar - 1) * dimensoes.value.espacamento
  const xBasePredio = (dimensoes.value.stageWidth - larguraTotal) / 2

  // Calcular posições dentro do prédio usando as funções corretas
  const xApartamento = xBasePredio + calcularPosicaoXApartamento(apartamento.posicao)
  const yApartamento = calcularPosicaoYApartamento(apartamento.andar, totalAndares)

  // Criar porta-pallet 3D (passa número do andar para controlar viga inferior)
  const grupoPallet = criarPortaPallet3D(xApartamento, yApartamento, apartamento.ocupado, apartamento.nome, apartamento.andar)

  // Se modo edição estiver ativo E apartamento for REAL (não fictício)
  if (props.modoEdicao && !apartamento.id.includes('-')) {

    // ÁREA DE EXCLUSÃO - ocupa todo o apartamento
    const areaExclusao = new Konva.Rect({
      x: xApartamento,
      y: yApartamento,
      width: dimensoes.value.larguraApartamento,
      height: dimensoes.value.alturaApartamento,
      fill: 'transparent'
    })

    // Ícone de exclusão (-) - SEMPRE VISÍVEL em cinza, centralizado
    const iconeExclusao = new Konva.Group({
      x: xApartamento + (dimensoes.value.larguraApartamento / 2),
      y: yApartamento + (dimensoes.value.alturaApartamento / 2),
      visible: true // SEMPRE VISÍVEL
    })

    const circuloExclusao = new Konva.Circle({
      x: 0, y: 0,
      radius: 20,
      fill: '#9E9E9E', // Cinza por padrão
      opacity: 0.6
    })

    const linhaExclusao = new Konva.Line({
      points: [-12, 0, 12, 0],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    iconeExclusao.add(circuloExclusao)
    iconeExclusao.add(linhaExclusao)

    // Eventos da área de exclusão - muda cor no hover
    areaExclusao.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaExclusao.fill('rgba(255, 0, 0, 0.2)')
      circuloExclusao.fill('#F44336') // Vermelho no hover
      circuloExclusao.opacity(0.9)
      layer.draw()
    })

    areaExclusao.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaExclusao.fill('transparent')
      circuloExclusao.fill('#9E9E9E') // Volta ao cinza
      circuloExclusao.opacity(0.6)
      layer.draw()
    })

    areaExclusao.on('click', (e: any) => {
      e.cancelBubble = true
      emit('apartamentoExclusaoClicado', apartamento)
    })

    // Adicionar eventos ao ícone também
    iconeExclusao.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      areaExclusao.fill('rgba(255, 0, 0, 0.2)')
      circuloExclusao.fill('#F44336')
      circuloExclusao.opacity(0.9)
      layer.draw()
    })

    iconeExclusao.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      areaExclusao.fill('transparent')
      circuloExclusao.fill('#9E9E9E')
      circuloExclusao.opacity(0.6)
      layer.draw()
    })

    iconeExclusao.on('click', (e: any) => {
      e.cancelBubble = true
      emit('apartamentoExclusaoClicado', apartamento)
    })

    // Adicionar elementos na ordem correta (z-index)
    layer.add(grupoPallet)      // Porta-pallet 3D primeiro
    layer.add(areaExclusao)     // Área de exclusão sobre o pallet
    layer.add(iconeExclusao)    // Ícone por último para ficar por cima
  } else {
    // Modo normal (sem edição) - evento no porta-pallet inteiro
    grupoPallet.on('click', (e: any) => {
      e.cancelBubble = true
      emit('apartamentoClicado', apartamento)
    })

    grupoPallet.on('mouseenter', () => {
      document.body.style.cursor = 'pointer'
      grupoPallet.opacity(0.9)
      layer.draw()
    })

    grupoPallet.on('mouseleave', () => {
      document.body.style.cursor = 'default'
      grupoPallet.opacity(1)
      layer.draw()
    })

    // Adicionar porta-pallet no modo normal
    layer.add(grupoPallet)
  }
}

// Watch para recarregar quando predioData mudar
watch(() => props.predioData, async (novoPredioData, antigoPredioData) => {
  if (novoPredioData) {
    await renderizarCanvas()
  }
}, { immediate: true, deep: true })

// Watch para recarregar quando modoEdicao mudar
watch(() => props.modoEdicao, async () => {
  if (props.predioData) {
    await renderizarCanvas()
  }
})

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
  if (props.predioData) {
    // Atualizar largura inicial
    await nextTick()
    atualizarLarguraContainer()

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

// Expor métodos para componente pai
defineExpose({
  recarregar: renderizarCanvas,
  redimensionar: handleResize,
  stageRef,
  dimensoes
})
</script>

<template>
  <div class="grid-predio-konva" ref="containerRef">
    <!-- Loading State -->
    <div v-if="carregandoGrid" class="loading-container">
      <v-progress-circular indeterminate size="32" color="primary" />
      <p class="mt-2 text-body-2 text-grey">Carregando grid do prédio...</p>
    </div>

    <!-- Error State (se não houver dados do prédio) -->
    <div v-else-if="!carregandoGrid && !predioData" class="error-container">
      <v-icon color="warning" size="48" class="mb-3">mdi-domain-off</v-icon>
      <p class="text-body-2 text-grey mb-3">
        Dados do prédio não disponíveis
      </p>
    </div>

    <!-- Canvas Principal com Scroll -->
    <div v-else-if="!carregandoGrid && predioData" class="canvas-container">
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
.grid-predio-konva {
  width: 100%;
  height: 100%;
}

.canvas-container {
  width: 100%;
  height: auto; /* altura automática baseada no conteúdo */
  max-height: 80vh; /* altura máxima para evitar canvas muito grande */
  overflow: auto; /* permite scroll se necessário */
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  background: #fafafa;
  position: relative;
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


/* Personalizar scrollbars */
.canvas-container::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.canvas-container::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.canvas-container::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.canvas-container::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
</style>