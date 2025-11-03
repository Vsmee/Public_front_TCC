<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import NavigationBreadcrumb from './components/NavigationBreadcrumb.vue'
import GridPredioKonva from './components/GridPredioKonva.vue'
import DialogCriarApartamento from './components/DialogCriarApartamento.vue'
import DialogExcluirApartamento from './components/DialogExcluirApartamento.vue'
import DialogExcluirAndar from './components/DialogExcluirAndar.vue'
import MapaCalorDrawerPredio from './components/MapaCalorDrawerPredio.vue'
import HeatMapOverlayPredio from './components/HeatMapOverlayPredio.vue'
import TabelaEstoqueComCrud from '@/components/shared/TabelaEstoqueComCrud.vue'
import { useNavegacaoStore } from './stores/navegacaoStore'
import { useMapaCalorPredioStore } from './stores/mapaCalorPredioStore'
import { useWarehouseApiAxios } from './composables/useWarehouseApiAxios'
import { useApartamentoFicticio } from './composables/useApartamentoFicticio'
import { useApartamentoExclusao, type ApartamentoParaExcluir } from './composables/useApartamentoExclusao'
import { useAndarExclusao, type AndarParaExcluir } from './composables/useAndarExclusao'

// Rota e parâmetros
const route = useRoute()
const depositoId = Number(route.params.depositoId)
const predioId = Number(route.params.predioId)
const apartamentoIdQuery = route.query.apartamentoId as string | undefined

// Store de navegação e composables
const navegacaoStore = useNavegacaoStore()
const mapaCalorStore = useMapaCalorPredioStore()
const warehouseApi = useWarehouseApiAxios()
const { criarApartamentoComOptimisticUpdate } = useApartamentoFicticio()
const { excluirApartamentoComOptimisticUpdate } = useApartamentoExclusao()
const { excluirAndarComOptimisticUpdate } = useAndarExclusao()

// Estados locais
const predioData = ref<PredioGrid | null>(null)
const ruaNome = ref<string>('')
const tipoSelecao = ref<'predio' | 'apartamento'>('predio')
const apartamentoSelecionado = ref<ApartamentoGrid | null>(null)
const produtosApartamento = ref<Produto[]>([])
const carregandoProdutos = ref(false)
const erroProdutos = ref<string | null>(null)
const modoEdicao = ref(false)

// Estados para edição do prédio
const predioNome = ref('')
const predioCodigo = ref('')
const predioDepositoId = ref<number | null>(null)
const predioRuaId = ref<number | null>(null)
const depositos = ref<{id: number, nome: string}[]>([])
const ruas = ref<{id: number, nome: string}[]>([])
const predioOriginal = ref<any>(null)
const salvandoPredio = ref(false)
const carregandoDepositos = ref(false)
const carregandoRuas = ref(false)

// Estados para feedback de criação de andar
const criandoAndar = ref(false)
const andarCriadoSucesso = ref(false)
const andarCriadoErro = ref(false)

// Estados para criação de apartamento
const dialogCriarApartamentoAberto = ref(false)
const andarSelecionadoParaCriarApartamento = ref<number | null>(null)
const andarIdSelecionado = ref<number | null>(null)
const criandoApartamento = ref(false)
const apartamentoCriadoSucesso = ref(false)
const apartamentoCriadoErro = ref(false)

// Estados para exclusão de apartamento
const dialogExcluirApartamentoAberto = ref(false)
const apartamentoParaExcluir = ref<ApartamentoGrid | null>(null)
const excluindoApartamento = ref(false)
const apartamentoExcluidoSucesso = ref(false)
const apartamentoExcluidoErro = ref(false)
const mensagemErroApartamento = ref('')

// Estados para exclusão de andar
const dialogExcluirAndarAberto = ref(false)
const andarParaExcluir = ref<{ numero: number; id: number | null } | null>(null)
const excluindoAndar = ref(false)
const andarExcluidoSucesso = ref(false)
const andarExcluidoErro = ref(false)
const mensagemErroAndar = ref('')

// Estados para feedback de edição do prédio
const predioEditadoSucesso = ref(false)
const predioEditadoErro = ref(false)
const mensagemErroPredio = ref('')

// Computadas reativas do composable
const carregando = computed(() => warehouseApi.carregando.value)
const erro = computed(() => warehouseApi.erro.value)

// Estados do mapa de calor
const mapaCalorAtivo = computed(() => mapaCalorStore.isMapaCalorAtivo)
const dadosMapaCalor = computed(() => mapaCalorStore.dadosMapaCalor)
const gridPredioRef = ref<InstanceType<typeof GridPredioKonva> | null>(null)

// Interface para dados do prédio (compatível com GridPredioKonva)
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
  andaresMap?: Map<number, number> // Mapeia numeroAndar → andarId (da API)
}

// Interface para produtos do estoque (nova API)
interface Produto {
  produto_id: number
  produto_nome: string
  produto_codigo: string
  quantidade_atual: number
  apartamento_id: number
  apartamento_nome: string
  ultima_movimentacao: string
}

// Função para converter dados da API para PredioGrid
const converterApiParaPredioGrid = (apiPredio: any): PredioGrid => {
  const apartamentos: ApartamentoGrid[] = []
  const andaresMap = new Map<number, number>() // Mapear numeroAndar → andarId

  // Se não há andares, retornar prédio vazio
  if (!apiPredio.andares || apiPredio.andares.length === 0) {
    return {
      id: apiPredio.id.toString(),
      nome: apiPredio.nome,
      totalAndares: 0,
      apartamentosPorAndar: 0,
      apartamentos: [],
      andaresMap
    }
  }

  // Determinar apartamentos por andar (usando o andar com mais apartamentos)
  const apartamentosPorAndar = Math.max(
    ...apiPredio.andares.map((andar: any) => andar.apartamentos ? andar.apartamentos.length : 0),
    1 // mínimo 1
  )

  // Converter apartamentos da API
  apiPredio.andares.forEach((andar: any) => {
    // Mapear numeroAndar → andarId
    andaresMap.set(andar.numero, andar.id)
    if (andar.apartamentos && andar.apartamentos.length > 0) {
      andar.apartamentos.forEach((apartamento: any, index: number) => {
        apartamentos.push({
          id: apartamento.id.toString(),
          nome: apartamento.nome,
          codigo: apartamento.codigo || `A${andar.numero}-${(index + 1).toString().padStart(2, '0')}`,
          andar: andar.numero,
          posicao: index + 1,
          ocupado: true
        })
      })
    }

    // Preencher posições vazias se necessário
    const apartamentosNoAndar = andar.apartamentos ? andar.apartamentos.length : 0
    for (let posicao = apartamentosNoAndar + 1; posicao <= apartamentosPorAndar; posicao++) {
      apartamentos.push({
        id: `${apiPredio.id}-${andar.numero}-${posicao}`,
        nome: `${andar.numero}${posicao.toString().padStart(2, '0')}`,
        codigo: `A${andar.numero}-${posicao.toString().padStart(2, '0')}`,
        andar: andar.numero,
        posicao: posicao,
        ocupado: false,
        produtoCount: 0,
        alertas: 0
      })
    }
  })

  return {
    id: apiPredio.id.toString(),
    nome: apiPredio.nome,
    totalAndares: apiPredio.andares.length,
    apartamentosPorAndar,
    apartamentos,
    andaresMap
  }
}

// Carregamento de dados do prédio via API sem cache
const carregarDadosPredioSemCache = async () => {
  try {
    // Limpar cache antes de buscar
    warehouseApi.limparCache()

    // Buscar via estrutura completa (que tem os andares)
    const apiPredio = await warehouseApi.buscarDadosPredio(depositoId, predioId)

    predioData.value = converterApiParaPredioGrid(apiPredio)
    navegacaoStore.navegarParaPredio(predioId.toString(), predioData.value.nome)
  } catch (error) {
    throw error
  }
}

// Carregamento de dados do prédio via API
const carregarDadosPredio = async () => {
  try {
    const apiPredio = await warehouseApi.buscarDadosPredio(depositoId, predioId)
    predioData.value = converterApiParaPredioGrid(apiPredio)
    ruaNome.value = (apiPredio as any).rua_nome || null // Extrair nome da rua do retorno da API (pode ser null)
    navegacaoStore.navegarParaPredio(predioId.toString(), predioData.value.nome)

    // Preencher dados para edição
    preencherDadosPredio(apiPredio)

    // Se veio apartamentoId na query, selecionar automaticamente após render completo
    if (apartamentoIdQuery && predioData.value) {
      await nextTick()

      // Aguardar um pouco mais para garantir que o canvas foi renderizado
      setTimeout(() => {
        const apartamentoEncontrado = predioData.value?.apartamentos.find(
          apt => apt.id.toString() === apartamentoIdQuery.toString()
        )

        if (apartamentoEncontrado) {
          handleApartamentoClicado(apartamentoEncontrado)
        }
      }, 300)
    }
  } catch (error) {
    throw error
  }
}

// Salvar alterações do prédio
const salvarEdicaoPredio = async () => {
  salvandoPredio.value = true

  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token

    const payload = {
      nome: predioNome.value,
      codigo: predioCodigo.value,
      deposito_id: predioDepositoId.value,
      rua_id: predioRuaId.value // pode ser null
    }

    await axios.put(`http://localhost:3000/api/predios/${predioId}`, payload, {
      headers: { Authorization: `Bearer ${token}` }
    })

    // Feedback de sucesso
    predioEditadoSucesso.value = true
    setTimeout(() => {
      predioEditadoSucesso.value = false
    }, 3000)

    // Recarregar dados sem cache
    await carregarDadosPredioSemCache()

    // Sair do modo de edição
    modoEdicao.value = false

  } catch (e: any) {
    // Feedback de erro
    predioEditadoErro.value = true
    mensagemErroPredio.value = e.response?.data?.message || 'Erro ao salvar alterações do prédio'
    setTimeout(() => {
      predioEditadoErro.value = false
    }, 5000)
  } finally {
    salvandoPredio.value = false
  }
}

// Cancelar edição do prédio
const cancelarEdicaoPredio = () => {
  // Restaurar valores originais
  if (predioOriginal.value) {
    predioNome.value = predioOriginal.value.nome
    predioCodigo.value = predioOriginal.value.codigo
    predioDepositoId.value = predioOriginal.value.deposito_id
    predioRuaId.value = predioOriginal.value.rua_id
  }

  // Sair do modo de edição
  modoEdicao.value = false
}

// Toggle modo de edição
const toggleModoEdicao = () => {
  modoEdicao.value = !modoEdicao.value

  // Desativar mapa de calor ao entrar no modo de edição
  if (modoEdicao.value && mapaCalorAtivo.value) {
    mapaCalorStore.desativarMapaCalor()
  }
}

// Toggle mapa de calor
const toggleMapaCalor = () => {
  mapaCalorStore.toggleMapaCalor()
}

// Computadas
const hasData = computed(() => !!predioData.value)

// Métricas calculadas dinamicamente
const metricas = computed(() => {
  if (!predioData.value) return null

  const apartamentosOcupados = predioData.value.apartamentos.filter(apt => apt.ocupado).length
  const totalApartamentos = predioData.value.apartamentos.length
  const apartamentosComAlertas = predioData.value.apartamentos.filter(apt => apt.alertas && apt.alertas > 0).length
  const posicoesCriticas = predioData.value.apartamentos.filter(apt => apt.alertas && apt.alertas >= 3).length

  return {
    ocupacao: totalApartamentos > 0 ? Math.round((apartamentosOcupados / totalApartamentos) * 100) : 0,
    totalPallets: apartamentosOcupados * 5, // estimativa
    alertasAtivos: apartamentosComAlertas,
    posicoesCriticas,
    apartamentosOcupados,
    apartamentosVazios: totalApartamentos - apartamentosOcupados,
    totalApartamentos
  }
})

// Métricas de produtos do apartamento selecionado (baseado em dados reais da API)
const metricasProdutos = computed(() => {
  if (!produtosApartamento.value || produtosApartamento.value.length === 0) {
    return null
  }

  const totalSKUs = produtosApartamento.value.length
  const quantidadeTotal = produtosApartamento.value.reduce(
    (sum, p) => sum + (p.quantidade_atual || 0), 0
  )

  // Assumindo capacidade máxima fictícia de 1000 unidades por apartamento
  const capacidadeMaxima = 1000
  const capacidadeUtilizada = Math.min(
    Math.round((quantidadeTotal / capacidadeMaxima) * 100),
    100
  )

  // Última movimentação (produto mais recente)
  const produtoMaisRecente = [...produtosApartamento.value]
    .sort((a, b) => new Date(b.ultima_movimentacao).getTime() - new Date(a.ultima_movimentacao).getTime())[0]

  const diasDesdeMovimentacao = produtoMaisRecente
    ? Math.floor(
        (Date.now() - new Date(produtoMaisRecente.ultima_movimentacao).getTime()) / (1000 * 60 * 60 * 24)
      )
    : null

  // Alertas baseados em regras simples
  const produtosComEstoqueBaixo = produtosApartamento.value.filter(p => p.quantidade_atual < 10).length

  return {
    totalSKUs,
    quantidadeTotal,
    capacidadeUtilizada,
    diasDesdeMovimentacao,
    alertas: produtosComEstoqueBaixo
  }
})

// Buscar depósitos
const buscarDepositos = async () => {
  carregandoDepositos.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token
    const response = await axios.get('http://localhost:3000/api/depositos', {
      headers: { Authorization: `Bearer ${token}` }
    })
    depositos.value = response.data
  } catch (e) {
    console.error('Erro ao buscar depósitos:', e)
  } finally {
    carregandoDepositos.value = false
  }
}

// Buscar ruas por depósito
const buscarRuasPorDeposito = async (depositoIdParam: number) => {
  if (!depositoIdParam) {
    ruas.value = []
    return
  }

  carregandoRuas.value = true
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token
    const response = await axios.get(
      `http://localhost:3000/api/ruas/por-deposito/${depositoIdParam}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    ruas.value = response.data
  } catch (e) {
    console.error('Erro ao buscar ruas:', e)
    ruas.value = []
  } finally {
    carregandoRuas.value = false
  }
}

// Preencher dados do prédio para edição
const preencherDadosPredio = (apiPredio: any) => {
  predioNome.value = apiPredio.nome || ''
  predioCodigo.value = apiPredio.codigo || ''
  predioDepositoId.value = depositoId
  predioRuaId.value = apiPredio.rua_id || null

  // Guardar backup para cancelamento
  predioOriginal.value = {
    nome: apiPredio.nome,
    codigo: apiPredio.codigo,
    deposito_id: depositoId,
    rua_id: apiPredio.rua_id
  }
}

// Watch para recarregar ruas quando mudar depósito
watch(predioDepositoId, async (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior && novoDepositoId) {
    predioRuaId.value = null
    await buscarRuasPorDeposito(novoDepositoId)
  }
})

// Handlers
const handleRetry = () => {
  carregarDadosPredio()
}

// Carregar produtos do apartamento via API de estoque (nova arquitetura)
const carregarProdutosApartamento = async (apartamentoId: string) => {
  carregandoProdutos.value = true
  erroProdutos.value = null
  produtosApartamento.value = []

  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token

    if (!token) {
      throw new Error('Token não encontrado. Faça login novamente.')
    }

    // Usar novo endpoint de estoque ao invés de produtos
    const url = `http://localhost:3000/api/estoque/apartamento/${apartamentoId}`
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })

    produtosApartamento.value = Array.isArray(response.data) ? response.data : []
  } catch (error: any) {
    erroProdutos.value = 'Não foi possível carregar o estoque do apartamento'
    produtosApartamento.value = []
  } finally {
    carregandoProdutos.value = false
  }
}

const handleApartamentoClicado = (apartamento: ApartamentoGrid) => {
  tipoSelecao.value = 'apartamento'
  apartamentoSelecionado.value = apartamento
  carregarProdutosApartamento(apartamento.id)
}

const handlePredioClicado = () => {
  tipoSelecao.value = 'predio'
  apartamentoSelecionado.value = null
  produtosApartamento.value = []
  erroProdutos.value = null
}

// Handler para optimistic update - adiciona andar localmente
const handleOptimisticUpdate = (numeroAndar: number) => {
  if (!predioData.value) return


  // Mostrar feedback visual
  criandoAndar.value = true
  andarCriadoSucesso.value = false

  // Criar apartamento vazio para o novo andar (estrutura mínima)
  const novoApartamento: ApartamentoGrid = {
    id: `temp-apt-${Date.now()}`,
    nome: `Andar ${numeroAndar}`,
    codigo: `A${numeroAndar}-01`,
    andar: numeroAndar,
    posicao: 1,
    ocupado: false,
    produtoCount: 0,
    alertas: 0
  }

  // Atualizar predioData localmente (sem API)
  predioData.value = {
    ...predioData.value,
    totalAndares: numeroAndar,
    apartamentosPorAndar: Math.max(predioData.value.apartamentosPorAndar, 1),
    apartamentos: [...predioData.value.apartamentos, novoApartamento]
  }

}

// Handler de confirmação - mostrar sucesso e atualizar andaresMap
const handleConfirmacao = async (andarReal: any) => {

  // Mostrar sucesso
  criandoAndar.value = false
  andarCriadoSucesso.value = true

  // Ocultar mensagem de sucesso após 3s
  setTimeout(() => {
    andarCriadoSucesso.value = false
  }, 3000)

  // IMPORTANTE: Atualizar andaresMap com o ID real do andar criado
  if (predioData.value && andarReal && andarReal.id && andarReal.numero) {

    // Criar novo Map com os valores antigos + novo valor
    const novoMap = new Map(predioData.value.andaresMap || [])
    novoMap.set(andarReal.numero, andarReal.id)

    // Atualizar predioData de forma reativa
    predioData.value = {
      ...predioData.value,
      andaresMap: novoMap
    }
  }
}

// Handler de erro - reverter optimistic update
const handleErro = (andarTemp: any) => {
  if (!predioData.value) return


  // Mostrar erro
  criandoAndar.value = false
  andarCriadoSucesso.value = false
  andarCriadoErro.value = true

  // Ocultar mensagem de erro após 5s
  setTimeout(() => {
    andarCriadoErro.value = false
  }, 5000)

  // Remover apartamentos temporários do andar que falhou
  predioData.value = {
    ...predioData.value,
    totalAndares: Math.max(predioData.value.totalAndares - 1, 0),
    apartamentos: predioData.value.apartamentos.filter(
      apt => apt.andar !== andarTemp.numero
    )
  }

}

// Handler para abrir dialog de criar apartamento
const handleApartamentoFicticioClicado = (numeroAndar: number, andarId: number | null) => {

  // Buscar o ID real do andar no mapa
  const andarIdReal = predioData.value?.andaresMap?.get(numeroAndar) || null


  if (!andarIdReal) {
    return
  }

  andarSelecionadoParaCriarApartamento.value = numeroAndar
  andarIdSelecionado.value = andarIdReal
  dialogCriarApartamentoAberto.value = true
}

// Handler para fechar dialog
const handleFecharDialogApartamento = () => {
  dialogCriarApartamentoAberto.value = false
  andarSelecionadoParaCriarApartamento.value = null
  andarIdSelecionado.value = null
}

// Handler para criar apartamento
const handleCriarApartamento = async (dados: { nome: string; codigo: string; andar_id: number }) => {

  // Fechar dialog
  dialogCriarApartamentoAberto.value = false

  // Usar optimistic update
  await criarApartamentoComOptimisticUpdate(
    dados.nome,
    dados.codigo,
    dados.andar_id,
    {
      onOptimisticUpdate: (aptTemp) => {

        // Mostrar feedback
        criandoApartamento.value = true
        apartamentoCriadoSucesso.value = false

        // Atualizar UI com apartamento temporário
        if (!predioData.value) return

        const numeroAndar = andarSelecionadoParaCriarApartamento.value
        if (!numeroAndar) return

        // IMPORTANTE: Remover apartamentos fictícios deste andar (IDs com formato "predioId-andar-posicao")
        const apartamentosSemFicticios = predioData.value.apartamentos.filter(
          apt => !(apt.andar === numeroAndar && apt.id.includes('-'))
        )

        // Determinar próxima posição no andar (considerando apenas apartamentos reais)
        const apartamentosReaisNoAndar = apartamentosSemFicticios.filter(apt => apt.andar === numeroAndar)
        const proximaPosicao = apartamentosReaisNoAndar.length + 1


        const novoApartamento: ApartamentoGrid = {
          id: aptTemp.id,
          nome: aptTemp.nome,
          codigo: aptTemp.codigo,
          andar: numeroAndar,
          posicao: proximaPosicao,
          ocupado: true, // Apartamento real é considerado ocupado
          produtoCount: 0,
          alertas: 0
        }

        predioData.value = {
          ...predioData.value,
          apartamentos: [...apartamentosSemFicticios, novoApartamento]
        }
      },
      onSuccess: (aptReal) => {

        // Mostrar sucesso
        criandoApartamento.value = false
        apartamentoCriadoSucesso.value = true

        setTimeout(() => {
          apartamentoCriadoSucesso.value = false
        }, 3000)

        // Atualizar apartamento temporário com ID real se necessário
        if (!predioData.value || !aptReal) return

        const indexTemp = predioData.value.apartamentos.findIndex(apt => apt.id.startsWith('temp-apt-'))
        if (indexTemp !== -1 && aptReal.id) {
          const apartamentosAtualizados = [...predioData.value.apartamentos]
          apartamentosAtualizados[indexTemp] = {
            ...apartamentosAtualizados[indexTemp],
            id: aptReal.id.toString()
          }
          predioData.value = {
            ...predioData.value,
            apartamentos: apartamentosAtualizados
          }
        }
      },
      onError: (aptTemp) => {

        // Mostrar erro
        criandoApartamento.value = false
        apartamentoCriadoSucesso.value = false
        apartamentoCriadoErro.value = true

        setTimeout(() => {
          apartamentoCriadoErro.value = false
        }, 5000)

        // Reverter - remover apartamento temporário
        if (!predioData.value) return

        predioData.value = {
          ...predioData.value,
          apartamentos: predioData.value.apartamentos.filter(apt => apt.id !== aptTemp.id)
        }
      }
    }
  )
}

// Handler para abrir dialog de excluir apartamento
const handleApartamentoExclusaoClicado = (apartamento: ApartamentoGrid) => {
  apartamentoParaExcluir.value = apartamento
  dialogExcluirApartamentoAberto.value = true
}

// Handler para fechar dialog de excluir apartamento
const handleFecharDialogExcluirApartamento = () => {
  dialogExcluirApartamentoAberto.value = false
  apartamentoParaExcluir.value = null
}

// Handler para confirmar exclusão de apartamento
const handleConfirmarExclusaoApartamento = async () => {
  if (!apartamentoParaExcluir.value || !predioData.value) return

  const apartamento = apartamentoParaExcluir.value
  dialogExcluirApartamentoAberto.value = false

  await excluirApartamentoComOptimisticUpdate(
    {
      id: apartamento.id,
      nome: apartamento.nome,
      codigo: apartamento.codigo,
      andar: apartamento.andar
    },
    {
      onOptimisticUpdate: (aptExcluir) => {

        excluindoApartamento.value = true
        apartamentoExcluidoSucesso.value = false

        if (!predioData.value) return

        // Remover apartamento da UI
        predioData.value = {
          ...predioData.value,
          apartamentos: predioData.value.apartamentos.filter(apt => apt.id !== aptExcluir.id)
        }
      },
      onSuccess: () => {

        excluindoApartamento.value = false
        apartamentoExcluidoSucesso.value = true

        setTimeout(() => {
          apartamentoExcluidoSucesso.value = false
        }, 3000)
      },
      onError: (aptExcluir, mensagem) => {

        excluindoApartamento.value = false
        apartamentoExcluidoSucesso.value = false
        apartamentoExcluidoErro.value = true
        mensagemErroApartamento.value = mensagem

        setTimeout(() => {
          apartamentoExcluidoErro.value = false
        }, 5000)

        // Reverter - readicionar apartamento
        if (!predioData.value) return

        const apartamentoOriginal: ApartamentoGrid = {
          id: aptExcluir.id,
          nome: aptExcluir.nome,
          codigo: aptExcluir.codigo,
          andar: aptExcluir.andar,
          posicao: apartamento.posicao,
          ocupado: apartamento.ocupado,
          produtoCount: apartamento.produtoCount,
          alertas: apartamento.alertas
        }

        predioData.value = {
          ...predioData.value,
          apartamentos: [...predioData.value.apartamentos, apartamentoOriginal]
        }
      }
    }
  )
}

// Handler para abrir dialog de excluir andar
const handleAndarExclusaoClicado = (numeroAndar: number, andarId: number | null) => {

  // Buscar o ID real do andar no mapa
  const andarIdReal = predioData.value?.andaresMap?.get(numeroAndar) || null

  if (!andarIdReal) {
    return
  }

  andarParaExcluir.value = { numero: numeroAndar, id: andarIdReal }
  dialogExcluirAndarAberto.value = true
}

// Handler para fechar dialog de excluir andar
const handleFecharDialogExcluirAndar = () => {
  dialogExcluirAndarAberto.value = false
  andarParaExcluir.value = null
}

// Handler para confirmar exclusão de andar
const handleConfirmarExclusaoAndar = async () => {
  if (!andarParaExcluir.value || !predioData.value) return

  const andar = andarParaExcluir.value
  dialogExcluirAndarAberto.value = false

  await excluirAndarComOptimisticUpdate(
    {
      id: andar.id!,
      numero: andar.numero
    },
    {
      onOptimisticUpdate: (andarExcluir) => {

        excluindoAndar.value = true
        andarExcluidoSucesso.value = false

        if (!predioData.value) return

        // Remover andar da UI (remove todos apartamentos deste andar)
        predioData.value = {
          ...predioData.value,
          totalAndares: Math.max(predioData.value.totalAndares - 1, 0),
          apartamentos: predioData.value.apartamentos.filter(apt => apt.andar !== andarExcluir.numero)
        }

        // Remover do andaresMap
        if (predioData.value.andaresMap) {
          const novoMap = new Map(predioData.value.andaresMap)
          novoMap.delete(andarExcluir.numero)
          predioData.value.andaresMap = novoMap
        }
      },
      onSuccess: () => {

        excluindoAndar.value = false
        andarExcluidoSucesso.value = true

        setTimeout(() => {
          andarExcluidoSucesso.value = false
        }, 3000)
      },
      onError: (andarExcluir, mensagem) => {

        excluindoAndar.value = false
        andarExcluidoSucesso.value = false
        andarExcluidoErro.value = true
        mensagemErroAndar.value = mensagem

        setTimeout(() => {
          andarExcluidoErro.value = false
        }, 5000)

        // Reverter - readicionar andar
        if (!predioData.value) return

        predioData.value = {
          ...predioData.value,
          totalAndares: predioData.value.totalAndares + 1
        }

        // Readicionar ao andaresMap
        if (predioData.value.andaresMap && andar.id) {
          const novoMap = new Map(predioData.value.andaresMap)
          novoMap.set(andarExcluir.numero, andar.id)
          predioData.value.andaresMap = novoMap
        }
      }
    }
  )
}

// Inicializar quando componente for montado
onMounted(async () => {
  await carregarDadosPredio()
  await buscarDepositos()

  // Buscar ruas do depósito atual
  if (depositoId) {
    await buscarRuasPorDeposito(depositoId)
  }
})

onUnmounted(() => {
  // Resetar store do mapa de calor ao sair da tela
  mapaCalorStore.resetar()
})
</script>

<template>
  <div>
    <!-- Navigation Breadcrumb com Toolbar -->
    <NavigationBreadcrumb
      showToolbar
      :show-mapa-calor="true"
      :show-edit-mode="true"
      :hasData="hasData"
      :editMode="modoEdicao"
      :mapaCalorAtivo="mapaCalorAtivo"
      @toggleEditMode="toggleModoEdicao"
      @toggleMapaCalor="toggleMapaCalor"
    />

    <!-- Loading State -->
    <v-container v-if="carregando" class="text-center py-12">
      <v-progress-circular indeterminate size="64" color="primary" />
      <p class="mt-4 text-h6">Carregando...</p>
    </v-container>

    <!-- Error State -->
    <v-container v-else-if="erro" class="text-center py-12">
      <v-alert type="error" class="mb-4">{{ erro }}</v-alert>
      <v-btn color="primary" variant="outlined" @click="handleRetry">
        Tentar Novamente
      </v-btn>
    </v-container>

    <!-- Conteúdo Principal -->
    <div v-else>
      <v-row v-if="hasData && predioData">
        <!-- Canvas do Prédio -->
        <v-col cols="12" md="6">
          <v-card class="mb-4">
            <v-card-title>
              <v-icon class="me-2">mdi-view-grid</v-icon>
              Layout do Prédio
              <v-chip
                v-if="!ruaNome"
                size="small"
                color="warning"
                variant="tonal"
                class="ml-2"
              >
                Sem rua vinculada
              </v-chip>
            </v-card-title>
            <v-card-text>
              <!-- Grid Konva do Prédio -->
              <GridPredioKonva
                ref="gridPredioRef"
                :predio-id="predioId.toString()"
                :predio-data="predioData"
                :rua-nome="ruaNome || ''"
                :modo-edicao="modoEdicao"
                @apartamentoClicado="handleApartamentoClicado"
                @predioClicado="handlePredioClicado"
                @optimisticUpdate="handleOptimisticUpdate"
                @confirmacao="handleConfirmacao"
                @erro="handleErro"
                @apartamentoFicticioClicado="handleApartamentoFicticioClicado"
                @apartamentoExclusaoClicado="handleApartamentoExclusaoClicado"
                @andarExclusaoClicado="handleAndarExclusaoClicado"
              />

              <!-- Overlay de Mapa de Calor -->
              <HeatMapOverlayPredio
                v-if="mapaCalorAtivo && dadosMapaCalor.length > 0 && gridPredioRef"
                :stage-ref="gridPredioRef.stageRef"
                :predio-data="predioData"
                :dados-mapa-calor="dadosMapaCalor"
                :dimensoes="gridPredioRef.dimensoes"
              />

              <!-- Alerta quando prédio não tem rua vinculada -->
              <v-alert
                v-if="!ruaNome"
                type="info"
                variant="tonal"
                density="compact"
                class="mt-3"
              >
                Este prédio não está vinculado a nenhuma rua
              </v-alert>

              <!-- Alerta simples quando não há andares -->
              <v-alert
                v-if="predioData.totalAndares === 0"
                type="info"
                variant="tonal"
                density="compact"
                class="mt-3"
              >
                Prédio sem andares cadastrados
              </v-alert>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Painel Lateral -->
        <v-col cols="12" md="6">
          <v-card class="mb-4">
            <v-card-title>
              <v-icon class="me-2">{{ tipoSelecao === 'predio' ? 'mdi-domain' : 'mdi-home' }}</v-icon>
              {{ tipoSelecao === 'predio' ? 'Informações do Prédio' : 'Informações do Apartamento' }}
            </v-card-title>
            <v-card-text>
              <!-- Conteúdo do Prédio -->
              <div v-if="tipoSelecao === 'predio'">
                <!-- Dados Cadastrais do Prédio -->
                <div class="mb-4">
                  <h4 class="text-h6 mb-3">Dados Cadastrais</h4>

                  <v-text-field
                    label="Nome"
                    v-model="predioNome"
                    :readonly="!modoEdicao"
                    :variant="modoEdicao ? 'outlined' : 'plain'"
                    density="compact"
                    hide-details
                    class="mb-2"
                  />

                  <v-text-field
                    label="Código"
                    v-model="predioCodigo"
                    :readonly="!modoEdicao"
                    :variant="modoEdicao ? 'outlined' : 'plain'"
                    density="compact"
                    hide-details
                    class="mb-2"
                  />

                  <!-- Depósito: text-field no modo visualização, select no modo edição -->
                  <v-text-field
                    v-if="!modoEdicao"
                    label="Depósito"
                    :model-value="depositos.find(d => d.id === predioDepositoId)?.nome || 'Depósito P'"
                    readonly
                    variant="plain"
                    density="compact"
                    hide-details
                    class="mb-2"
                  />
                  <v-select
                    v-else
                    label="Depósito"
                    v-model="predioDepositoId"
                    :items="depositos"
                    item-title="nome"
                    item-value="id"
                    variant="outlined"
                    density="compact"
                    :loading="carregandoDepositos"
                    hide-details
                    class="mb-2"
                  />

                  <!-- Rua: text-field no modo visualização, select no modo edição -->
                  <v-text-field
                    v-if="!modoEdicao"
                    label="Rua (opcional)"
                    :model-value="predioRuaId ? (ruas.find(r => r.id === predioRuaId)?.nome || 'Carregando...') : 'Sem rua vinculada'"
                    readonly
                    variant="plain"
                    density="compact"
                    hide-details
                    class="mb-2"
                  >
                    <template v-slot:prepend-inner v-if="!predioRuaId">
                      <v-icon size="small" color="warning">mdi-alert-circle</v-icon>
                    </template>
                  </v-text-field>
                  <v-select
                    v-else
                    label="Rua (opcional)"
                    v-model="predioRuaId"
                    :items="ruas"
                    item-title="nome"
                    item-value="id"
                    variant="outlined"
                    density="compact"
                    clearable
                    :disabled="!predioDepositoId"
                    :loading="carregandoRuas"
                    hint="Vincule este prédio a uma rua ou deixe vazio"
                    persistent-hint
                    class="mb-2"
                  />

                  <!-- Botões de ação (só aparecem no modo de edição) -->
                  <div v-if="modoEdicao" class="d-flex gap-2 mt-3">
                    <v-btn
                      color="primary"
                      @click="salvarEdicaoPredio"
                      :loading="salvandoPredio"
                      :disabled="salvandoPredio"
                    >
                      Salvar
                    </v-btn>
                    <v-btn
                      variant="text"
                      @click="cancelarEdicaoPredio"
                      :disabled="salvandoPredio"
                    >
                      Cancelar
                    </v-btn>
                  </div>
                </div>

                <v-divider class="my-4" />

                <!-- Métricas Principais -->
                <div class="mb-4">
                  <h4 class="text-h6 mb-3">Métricas</h4>

                  <div v-if="metricas" class="mb-3">
                    <div class="d-flex justify-space-between mb-1">
                      <span>Taxa de Ocupação</span>
                      <span class="font-weight-bold">{{ metricas.ocupacao }}%</span>
                    </div>
                    <v-progress-linear
                      :model-value="metricas.ocupacao"
                      :color="metricas.ocupacao > 90 ? 'error' : metricas.ocupacao > 70 ? 'warning' : 'success'"
                    />
                  </div>

                  <v-divider v-if="metricas" class="my-3" />

                  <div v-if="metricas" class="mb-2">
                    <v-icon size="small" color="success" class="me-2">mdi-package-variant</v-icon>
                    <span>Total de Pallets: </span>
                    <span class="font-weight-bold">{{ metricas.totalPallets }}</span>
                  </div>

                  <div v-if="metricas" class="mb-2">
                    <v-icon size="small" color="warning" class="me-2">mdi-alert</v-icon>
                    <span>Alertas Ativos: </span>
                    <span class="font-weight-bold">{{ metricas.alertasAtivos }}</span>
                  </div>

                  <div v-if="metricas" class="mb-2">
                    <v-icon size="small" color="error" class="me-2">mdi-clock-alert</v-icon>
                    <span>Posições Críticas: </span>
                    <span class="font-weight-bold">{{ metricas.posicoesCriticas }}</span>
                  </div>
                </div>

                <!-- Status dos Apartamentos -->
                <div v-if="metricas" class="mb-4">
                  <h4 class="text-h6 mb-3">Status dos Apartamentos</h4>

                  <div class="mb-2">
                    <v-icon size="small" color="success" class="me-2">mdi-home</v-icon>
                    <span>Ocupados: </span>
                    <span class="font-weight-bold">{{ metricas.apartamentosOcupados }}</span>
                  </div>

                  <div class="mb-2">
                    <v-icon size="small" color="grey" class="me-2">mdi-home-outline</v-icon>
                    <span>Vazios: </span>
                    <span class="font-weight-bold">{{ metricas.apartamentosVazios }}</span>
                  </div>

                  <div class="mb-2">
                    <v-icon size="small" color="info" class="me-2">mdi-sigma</v-icon>
                    <span>Total: </span>
                    <span class="font-weight-bold">{{ metricas.totalApartamentos }}</span>
                  </div>
                </div>

              </div>

              <!-- Conteúdo do Apartamento -->
              <div v-else-if="tipoSelecao === 'apartamento' && apartamentoSelecionado">
                <!-- Botão para voltar para visão do prédio -->
                <v-btn
                  color="primary"
                  variant="text"
                  prepend-icon="mdi-arrow-left"
                  class="mb-3"
                  @click="handlePredioClicado"
                >
                  Voltar para o Prédio
                </v-btn>

                <v-divider class="mb-4" />

                <!-- Informações Básicas do Apartamento -->
                <div class="mb-4">
                  <h4 class="text-h6 mb-3">Informações Básicas</h4>

                  <div class="d-flex align-center justify-space-between">
                    <div class="text-center">
                      <div class="text-caption text-grey">Código</div>
                      <div class="font-weight-bold">{{ apartamentoSelecionado.codigo }}</div>
                    </div>
                    <v-divider vertical />
                    <div class="text-center">
                      <div class="text-caption text-grey">Nome</div>
                      <div class="font-weight-bold">{{ apartamentoSelecionado.nome }}</div>
                    </div>
                    <v-divider vertical />
                    <div class="text-center">
                      <div class="text-caption text-grey">Andar</div>
                      <div class="font-weight-bold">{{ apartamentoSelecionado.andar }}</div>
                    </div>
                    <v-divider vertical />
                    <div class="text-center">
                      <div class="text-caption text-grey">Posição</div>
                      <div class="font-weight-bold">{{ apartamentoSelecionado.posicao }}</div>
                    </div>
                    <v-divider vertical />
                    <div class="text-center">
                      <div class="text-caption text-grey">Status</div>
                      <v-chip
                        :color="apartamentoSelecionado.ocupado ? 'success' : 'grey'"
                        size="small"
                      >
                        {{ apartamentoSelecionado.ocupado ? 'Ocupado' : 'Vazio' }}
                      </v-chip>
                    </div>
                  </div>
                </div>

                <v-divider class="my-3" />

                <!-- Produtos no Apartamento (dados reais da API) -->
                <div v-if="carregandoProdutos" class="mb-4 text-center">
                  <v-progress-circular indeterminate color="primary" size="32" />
                  <p class="text-caption text-grey mt-2">Carregando produtos...</p>
                </div>

                <div v-else-if="erroProdutos" class="mb-4">
                  <v-alert type="warning" variant="tonal" density="compact">
                    {{ erroProdutos }}
                  </v-alert>
                </div>


                <!-- Tabela de Estoque Completa com CRUD -->
                <div v-if="!carregandoProdutos && produtosApartamento.length > 0" class="mb-4 tabela-estoque-apartamento">
                  <TabelaEstoqueComCrud
                    :estoque="produtosApartamento"
                    :carregando="carregandoProdutos"
                    :mostrar-botao-nova-entrada="false"
                    contexto="apartamento"
                    @atualizar="carregarProdutosApartamento(apartamentoSelecionado!.id)"
                  />
                </div>

              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Estado vazio -->
      <v-container v-else-if="hasData && !predioData" class="text-center py-12">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-domain-off</v-icon>
        <h3 class="text-h6 mb-2">Prédio não encontrado</h3>
        <p class="text-body-2 text-grey">Não foi possível carregar os dados deste prédio.</p>
      </v-container>
    </div>

  <!-- Snackbars de Feedback -->
  <v-snackbar
    v-model="criandoAndar"
    :timeout="-1"
    color="info"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-progress-circular
        indeterminate
        size="20"
        width="2"
        class="me-3"
      />
      <span>Salvando andar no servidor...</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="andarCriadoSucesso"
    :timeout="3000"
    color="success"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-check-circle</v-icon>
      <span>Andar criado com sucesso!</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="andarCriadoErro"
    :timeout="5000"
    color="error"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-alert-circle</v-icon>
      <span>Erro ao criar andar. Tente novamente.</span>
    </div>
  </v-snackbar>

  <!-- Dialog para criar apartamento -->
  <DialogCriarApartamento
    :open="dialogCriarApartamentoAberto"
    :andar-id="andarIdSelecionado"
    :predio-nome="predioData?.nome"
    :andar-numero="andarSelecionadoParaCriarApartamento"
    @close="handleFecharDialogApartamento"
    @created="handleCriarApartamento"
  />

  <!-- Snackbars para feedback de criação de apartamento -->
  <v-snackbar
    v-model="criandoApartamento"
    :timeout="-1"
    color="info"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-progress-circular
        indeterminate
        size="20"
        width="2"
        class="me-3"
      />
      <span>Salvando apartamento no servidor...</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="apartamentoCriadoSucesso"
    :timeout="3000"
    color="success"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-check-circle</v-icon>
      <span>Apartamento criado com sucesso!</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="apartamentoCriadoErro"
    :timeout="5000"
    color="error"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-alert-circle</v-icon>
      <span>Erro ao criar apartamento. Tente novamente.</span>
    </div>
  </v-snackbar>

  <!-- Dialogs de exclusão -->
  <DialogExcluirApartamento
    :open="dialogExcluirApartamentoAberto"
    :apartamento-nome="apartamentoParaExcluir?.nome"
    :apartamento-codigo="apartamentoParaExcluir?.codigo"
    :predio-nome="predioData?.nome"
    :andar-numero="apartamentoParaExcluir?.andar"
    @close="handleFecharDialogExcluirApartamento"
    @confirmed="handleConfirmarExclusaoApartamento"
  />

  <DialogExcluirAndar
    :open="dialogExcluirAndarAberto"
    :andar-numero="andarParaExcluir?.numero"
    :predio-nome="predioData?.nome"
    @close="handleFecharDialogExcluirAndar"
    @confirmed="handleConfirmarExclusaoAndar"
  />

  <!-- Snackbars para feedback de exclusão de apartamento -->
  <v-snackbar
    v-model="excluindoApartamento"
    :timeout="-1"
    color="warning"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-progress-circular
        indeterminate
        size="20"
        width="2"
        class="me-3"
      />
      <span>Excluindo apartamento...</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="apartamentoExcluidoSucesso"
    :timeout="3000"
    color="success"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-check-circle</v-icon>
      <span>Apartamento excluído com sucesso!</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="apartamentoExcluidoErro"
    :timeout="5000"
    color="error"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-alert-circle</v-icon>
      <span>{{ mensagemErroApartamento || 'Erro ao excluir apartamento. Tente novamente.' }}</span>
    </div>
  </v-snackbar>

  <!-- Snackbars para feedback de exclusão de andar -->
  <v-snackbar
    v-model="excluindoAndar"
    :timeout="-1"
    color="warning"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-progress-circular
        indeterminate
        size="20"
        width="2"
        class="me-3"
      />
      <span>Excluindo andar...</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="andarExcluidoSucesso"
    :timeout="3000"
    color="success"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-check-circle</v-icon>
      <span>Andar excluído com sucesso!</span>
    </div>
  </v-snackbar>

  <v-snackbar
    v-model="andarExcluidoErro"
    :timeout="5000"
    color="error"
    location="bottom right"
  >
    <div class="d-flex align-center">
      <v-icon class="me-2">mdi-alert-circle</v-icon>
      <span>{{ mensagemErroAndar || 'Erro ao excluir andar. Tente novamente.' }}</span>
    </div>
  </v-snackbar>

    <!-- Snackbars para feedback de edição do prédio -->
    <v-snackbar
      v-model="predioEditadoSucesso"
      :timeout="3000"
      color="success"
      location="bottom right"
    >
      <div class="d-flex align-center">
        <v-icon class="me-2">mdi-check-circle</v-icon>
        <span>Prédio atualizado com sucesso!</span>
      </div>
    </v-snackbar>

    <v-snackbar
      v-model="predioEditadoErro"
      :timeout="5000"
      color="error"
      location="bottom right"
    >
      <div class="d-flex align-center">
        <v-icon class="me-2">mdi-alert-circle</v-icon>
        <span>{{ mensagemErroPredio || 'Erro ao salvar alterações do prédio' }}</span>
      </div>
    </v-snackbar>

    <!-- Drawer de Mapa de Calor -->
    <MapaCalorDrawerPredio
      v-model="mapaCalorStore.isDrawerAberto"
      :deposito-id="depositoId.toString()"
      :predio-id="predioId.toString()"
      :predio-nome="predioData?.nome || ''"
      @fechar="mapaCalorStore.fecharDrawer()"
    />
  </div>
</template>

<style scoped>
/* Estilos compactos para tabela de estoque no contexto de apartamento */
.tabela-estoque-apartamento :deep(.v-data-table) {
  font-size: 0.875rem;
}

.tabela-estoque-apartamento :deep(.v-data-table-header) {
  font-size: 0.8125rem;
}

.tabela-estoque-apartamento :deep(.v-data-table__td),
.tabela-estoque-apartamento :deep(.v-data-table__th) {
  padding: 8px 12px !important;
  height: auto !important;
}

.tabela-estoque-apartamento :deep(.v-toolbar) {
  padding: 8px 12px !important;
}

.tabela-estoque-apartamento :deep(.v-toolbar-title) {
  font-size: 1rem;
}

.tabela-estoque-apartamento :deep(.v-btn) {
  font-size: 0.8125rem;
}

.tabela-estoque-apartamento :deep(.v-chip) {
  font-size: 0.75rem;
  height: 20px;
}

.tabela-estoque-apartamento :deep(.v-text-field) {
  font-size: 0.875rem;
}

/* Subtabela também compacta */
.tabela-estoque-apartamento :deep(.subtabela-estoque .v-data-table__td) {
  padding: 6px 8px !important;
  font-size: 0.8125rem;
}

.tabela-estoque-apartamento :deep(.subtabela-estoque .v-chip) {
  font-size: 0.6875rem;
  height: 18px;
}
</style>

