<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import { useEditorStore } from '../stores/editorStore'
import type { Celula } from '../stores/editorStore'
import axios from 'axios'
import { useRoute } from 'vue-router'

const props = defineProps<{
  celulas?: Celula[]
}>()

const emit = defineEmits<{
  updateCelula: [index: number, celula: Celula]
  updateCoordinates: [index: number, x: number, y: number]
  objectCreated: [type: 'rua' | 'predio', name: string]
}>()

const editorStore = useEditorStore()
const route = useRoute()

// Estados locais para o formulário de edição
const localNome = ref('')
const localCodigo = ref('')
const localX = ref(0)
const localY = ref(0)
const localRuaId = ref<number | null>(null)
const carregando = ref(false)
const erro = ref('')
const coordError = ref('')

// Lista de ruas do depósito
const ruas = ref<{id: number, nome: string}[]>([])
const carregandoRuas = ref(false)

// Computadas para facilitar acesso aos dados
const selectedObject = computed(() => editorStore.selectedObject)
const isOpen = computed(() => editorStore.isEditingSidebarOpen || editorStore.isCreateSidebarOpen)
const isCreateMode = computed(() => editorStore.isCreateSidebarOpen)
const createObjectType = computed(() => editorStore.createObjectType)
const createObjectPositions = computed(() => editorStore.createObjectPositions)

// Função para buscar ruas do depósito
const buscarRuas = async () => {
  const depositoId = route.params.id
  if (!depositoId) {
    ruas.value = []
    return
  }

  carregandoRuas.value = true
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const response = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    ruas.value = response.data
  } catch (e: any) {
    ruas.value = []
  } finally {
    carregandoRuas.value = false
  }
}

// Função para buscar dados completos do prédio (incluindo rua_id)
const buscarDadosPredio = async () => {
  if (!selectedObject.value || selectedObject.value.celula.tipo !== 'predio') {
    localRuaId.value = null
    return
  }

  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const depositoId = route.params.id

    const prediosResponse = await axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const predio = prediosResponse.data.find((p: any) =>
      (p.nome === selectedObject.value!.celula.nome) ||
      (p.codigo === selectedObject.value!.celula.nome)
    )

    if (predio) {
      localRuaId.value = predio.rua_id || null
    }
  } catch (e: any) {
    localRuaId.value = null
  }
}

// Função para sincronizar dados quando seleção muda
const syncLocalData = async () => {
  if (isCreateMode.value) {
    // Modo de criação - limpar campos
    localNome.value = ''
    localCodigo.value = ''
    localX.value = 0
    localY.value = 0
    localRuaId.value = null
    erro.value = ''
    coordError.value = ''

    // Buscar ruas se estiver criando um prédio
    if (createObjectType.value === 'predio') {
      await buscarRuas()
    }
  } else if (selectedObject.value) {
    // Modo de edição - preencher com dados existentes
    localNome.value = selectedObject.value.celula.nome
    localCodigo.value = '' // Código não está disponível na célula atual
    localX.value = selectedObject.value.celula.x
    localY.value = selectedObject.value.celula.y
    erro.value = ''
    coordError.value = ''

    // Buscar ruas e dados do prédio se for um prédio
    if (selectedObject.value.celula.tipo === 'predio') {
      await buscarRuas()
      await buscarDadosPredio()
    } else {
      localRuaId.value = null
    }
  } else {
    // Limpar tudo
    localNome.value = ''
    localCodigo.value = ''
    localX.value = 0
    localY.value = 0
    localRuaId.value = null
    erro.value = ''
    coordError.value = ''
  }
}

// Watchers para observar mudanças na seleção e modo de criação
const unwatchSelection = watch(selectedObject, (newSelection) => {
  syncLocalData()
}, { immediate: true })

const unwatchCreateMode = watch(isCreateMode, (newCreateMode) => {
  syncLocalData()
}, { immediate: true })

// Cleanup
onUnmounted(() => {
  unwatchSelection()
  unwatchCreateMode()
})

// Função para fechar o sidebar
const closeSidebar = () => {
  if (isCreateMode.value) {
    editorStore.closeCreateSidebar()
  } else {
    editorStore.closeEditingSidebar()
  }
}

// Função para salvar alterações
const salvarAlteracoes = async () => {
  if (isCreateMode.value) {
    await criarNovoObjeto()
  } else {
    await salvarAlteracoesExistente()
  }
}

// Função para criar novo objeto
const criarNovoObjeto = async () => {
  if (!localNome.value.trim()) {
    erro.value = 'Nome é obrigatório'
    return
  }
  
  if (!localCodigo.value.trim()) {
    erro.value = 'Código é obrigatório'
    return
  }
  
  carregando.value = true
  erro.value = ''
  
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const depositoId = route.params.id
    const tipo = createObjectType.value
    const posicoes = createObjectPositions.value
    
    if (!tipo || !posicoes.length) {
      throw new Error('Dados de criação inválidos')
    }
    
    // Preparar dados para criação
    const createData: any = {
      nome: localNome.value.trim(),
      codigo: localCodigo.value.trim(),
      deposito_id: depositoId,
      posicoes: posicoes
    }

    // Se for prédio, incluir rua_id (pode ser null)
    if (tipo === 'predio') {
      createData.rua_id = localRuaId.value
    }

    const endpoint = tipo === 'rua' ? 'ruas' : 'predios'
    
    // Fazer POST para criar no backend
    const response = await axios.post(`http://localhost:3000/api/${endpoint}`, createData, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
    
    carregando.value = false
    
    
    // Emitir evento para notificar criação
    emit('objectCreated', tipo, localNome.value)
    
    // Fechar sidebar e limpar seleção de área
    closeSidebar()
    
  } catch (error: any) {
    carregando.value = false
    const errorMsg = error?.response?.data?.message || error.message || 'Erro ao criar objeto'
    erro.value = errorMsg
  }
}

// Função para salvar alterações de objeto existente
const salvarAlteracoesExistente = async () => {
  if (!selectedObject.value) return
  
  // Verificar se há erros de coordenadas antes de salvar
  if (coordError.value) {
    erro.value = 'Corrija os erros de coordenadas antes de salvar'
    return
  }
  
  carregando.value = true
  erro.value = ''
  
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const tipo = selectedObject.value.celula.tipo
    const depositoId = route.params.id

    // Precisamos descobrir o ID da entidade e buscar TODAS as posições existentes
    let entityId: number | null = null
    let posicoesExistentes: {x: number, y: number}[] = []

    if (tipo === 'rua') {
      const ruasResponse = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const rua = ruasResponse.data.find((r: any) =>
        (r.nome === selectedObject.value!.celula.nome) ||
        (r.codigo === selectedObject.value!.celula.nome)
      )

      if (rua) {
        entityId = rua.id
        posicoesExistentes = rua.posicoes || []
      }
    } else if (tipo === 'predio') {
      const prediosResponse = await axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      const predio = prediosResponse.data.find((p: any) =>
        (p.nome === selectedObject.value!.celula.nome) ||
        (p.codigo === selectedObject.value!.celula.nome)
      )

      if (predio) {
        entityId = predio.id
        posicoesExistentes = predio.posicoes || []
      }
    }

    if (!entityId) {
      throw new Error(`${tipo === 'rua' ? 'Rua' : 'Prédio'} não encontrado no banco de dados`)
    }

    // Pegar posição original do objeto selecionado
    const originalX = selectedObject.value.originalPosition.x
    const originalY = selectedObject.value.originalPosition.y

    // Atualizar apenas a posição que foi editada, mantendo as outras
    const novasPosicoes = posicoesExistentes.map((pos: {x: number, y: number}) => {
      if (pos.x === originalX && pos.y === originalY) {
        return { x: localX.value, y: localY.value }
      }
      return pos
    })

    // Fazer o PUT para atualizar nome e coordenadas
    const updateData: any = {
      nome: localNome.value,
      posicoes: novasPosicoes
    }

    // Se for prédio, incluir rua_id
    if (tipo === 'predio') {
      updateData.rua_id = localRuaId.value
    }

    const endpoint = tipo === 'rua' ? 'ruas' : 'predios'

    await axios.put(`http://localhost:3000/api/${endpoint}/${entityId}`, updateData, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })
    
    // Atualizar o estado local após sucesso
    editorStore.updateSelectedObject({
      nome: localNome.value,
      x: localX.value,
      y: localY.value
    })
    
    // Confirmar mudanças no store (atualiza a posição original)
    editorStore.confirmChanges()
    
    carregando.value = false
    
    // Mostrar feedback de sucesso
    
    // Fechar sidebar após salvar
    closeSidebar()
    
  } catch (error: any) {
    carregando.value = false
    const errorMsg = error?.response?.data?.message || error.message || 'Erro ao salvar alterações'
    erro.value = errorMsg
  }
}

// Função para cancelar edição
const cancelarEdicao = () => {
  syncLocalData() // Resetar dados locais
  closeSidebar()
}

// Função para obter o título baseado no tipo
const getTitulo = () => {
  if (isCreateMode.value) {
    const tipo = createObjectType.value
    return tipo === 'predio' ? 'Criar Novo Prédio' : 'Criar Nova Rua'
  }
  
  if (!selectedObject.value) return 'Editar Elemento'
  const tipo = selectedObject.value.celula.tipo
  return tipo === 'predio' ? 'Editar Prédio' : 'Editar Rua'
}

// Função para obter o ícone baseado no tipo
const getIcon = () => {
  if (isCreateMode.value) {
    const tipo = createObjectType.value
    return tipo === 'predio' ? 'mdi-office-building' : 'mdi-road'
  }
  
  if (!selectedObject.value) return 'mdi-pencil'
  const tipo = selectedObject.value.celula.tipo
  return tipo === 'predio' ? 'mdi-office-building' : 'mdi-road'
}

// Função para validar coordenadas em tempo real (sem props.celulas)
const validateLocalCoordinates = (x: number, y: number): { valid: boolean; error?: string } => {
  // Validar se são números válidos
  if (isNaN(x) || isNaN(y)) {
    return { valid: false, error: 'Coordenadas devem ser números válidos' }
  }

  // Validar se não são negativos
  if (x < 0 || y < 0) {
    return { valid: false, error: 'Coordenadas não podem ser negativas' }
  }

  // Validação básica de limites (evitar coordenadas muito altas)
  if (x > 100 || y > 100) {
    return { valid: false, error: 'Coordenadas muito altas (máximo 100)' }
  }

  return { valid: true }
}

// Função para atualizar coordenadas em tempo real
const updateCoordinatesRealTime = () => {
  if (!selectedObject.value) return
  
  const validation = validateLocalCoordinates(localX.value, localY.value)
  if (!validation.valid) {
    coordError.value = validation.error || 'Erro de validação'
    return
  }
  
  // Validação adicional com array completo via store (se disponível)
  if (props.celulas) {
    const collision = props.celulas.find((c, i) => 
      i !== selectedObject.value!.index &&
      c.x === localX.value && 
      c.y === localY.value && 
      c.tipo !== 'vazio'
    )
    
    if (collision) {
      coordError.value = `Posição ocupada por: ${collision.nome}`
      return
    }
  }
  
  // Limpar erro se válido
  coordError.value = ''
  
  // Emitir evento para atualizar coordenadas no componente pai
  emit('updateCoordinates', selectedObject.value.index, localX.value, localY.value)
  
  // Atualizar o objeto selecionado localmente
  editorStore.updateSelectedObject({ x: localX.value, y: localY.value })
}
</script>

<template>
  <v-navigation-drawer
    :model-value="isOpen"
    @update:model-value="closeSidebar"
    location="right"
    temporary
    :width="400"
    :elevation="4"
    class="editing-sidebar"
  >
    <!-- Cabeçalho -->
    <div class="pa-4 d-flex align-center border-b">
      <v-icon :icon="getIcon()" class="mr-3" color="primary" size="24" />
      <div class="flex-grow-1">
        <h3 class="text-h6 font-weight-medium">{{ getTitulo() }}</h3>
        <div class="text-caption text-medium-emphasis">
          <span v-if="isCreateMode">
            {{ createObjectPositions?.length || 0 }} {{ createObjectPositions?.length === 1 ? 'posição selecionada' : 'posições selecionadas' }}
          </span>
          <span v-else>
            Posição: ({{ selectedObject?.celula.x }}, {{ selectedObject?.celula.y }})
          </span>
        </div>
      </div>
      <v-btn
        icon="mdi-close"
        variant="text"
        size="small"
        @click="closeSidebar"
        class="ml-2"
      />
    </div>

    <!-- Conteúdo principal -->
    <div class="pa-4" v-if="selectedObject || isCreateMode">
      <!-- Alerta de erro -->
      <v-alert
        v-if="erro"
        type="error"
        variant="tonal"
        class="mb-4"
        closable
        @click:close="erro = ''"
      >
        {{ erro }}
      </v-alert>

      <!-- Formulário de edição -->
      <v-form @submit.prevent="salvarAlteracoes">
        <!-- 1. Nome -->
        <div class="mb-4">
          <v-text-field
            v-model="localNome"
            :label="isCreateMode ?
              (createObjectType === 'predio' ? 'Nome do Prédio' : 'Nome da Rua') :
              (selectedObject?.celula.tipo === 'predio' ? 'Nome do Prédio' : 'Nome da Rua')"
            variant="outlined"
            density="compact"
            :prepend-inner-icon="getIcon()"
            required
            :disabled="carregando"
          />
        </div>

        <!-- 2. Código (só aparece no modo de criação) -->
        <div v-if="isCreateMode" class="mb-4">
          <v-text-field
            v-model="localCodigo"
            :label="createObjectType === 'predio' ? 'Código do Prédio' : 'Código da Rua'"
            variant="outlined"
            density="compact"
            prepend-inner-icon="mdi-identifier"
            required
            :disabled="carregando"
            hint="Código único para identificar o objeto"
            persistent-hint
          />
        </div>

        <!-- 3. Rua (só para prédios no modo edição e criação) -->
        <div v-if="(isCreateMode && createObjectType === 'predio') || (!isCreateMode && selectedObject?.celula.tipo === 'predio')" class="mb-4">
          <v-select
            v-model="localRuaId"
            label="Rua"
            :items="ruas"
            item-title="nome"
            item-value="id"
            variant="outlined"
            density="compact"
            prepend-inner-icon="mdi-road"
            :loading="carregandoRuas"
            clearable
            :disabled="carregando"
            hint="Rua à qual o prédio pertence"
            persistent-hint
          />
        </div>

        <!-- Seção de Coordenadas (só no modo de edição) -->
        <div v-if="!isCreateMode" class="mb-4">
          <div class="text-subtitle-2 mb-3 d-flex align-center">
            <v-icon icon="mdi-crosshairs-gps" size="20" class="mr-2" color="primary" />
            Coordenadas
          </div>
          
          <v-row>
            <v-col cols="6">
              <v-text-field
                v-model.number="localX"
                label="Posição X"
                variant="outlined"
                density="compact"
                type="number"
                min="0"
                max="100"
                :disabled="carregando"
                :error="!!coordError"
                @input="updateCoordinatesRealTime"
              />
            </v-col>
            <v-col cols="6">
              <v-text-field
                v-model.number="localY"
                label="Posição Y"
                variant="outlined"
                density="compact"
                type="number"
                min="0"
                max="100"
                :disabled="carregando"
                :error="!!coordError"
                @input="updateCoordinatesRealTime"
              />
            </v-col>
          </v-row>
          
          <!-- Alerta de erro de coordenadas -->
          <v-alert
            v-if="coordError"
            type="error"
            variant="tonal"
            density="compact"
            class="mt-2"
          >
            {{ coordError }}
          </v-alert>
          
          <!-- Feedback visual para coordenadas válidas -->
          <v-alert
            v-else-if="localX >= 0 && localY >= 0 && !coordError"
            :type="editorStore.hasCoordinateChanges() ? 'warning' : 'success'"
            variant="tonal"
            density="compact"
            class="mt-2"
          >
            <v-icon start>{{ editorStore.hasCoordinateChanges() ? 'mdi-pencil' : 'mdi-check-circle' }}</v-icon>
            {{ editorStore.hasCoordinateChanges() ? 'Modificado:' : 'Posição válida:' }} ({{ localX }}, {{ localY }})
          </v-alert>
        </div>

        <!-- Informações adicionais -->
        <v-card variant="tonal" class="mb-4">
          <v-card-text class="py-3">
            <div class="text-subtitle-2 mb-2">Informações</div>
            <div class="d-flex justify-space-between mb-1">
              <span class="text-body-2 text-medium-emphasis">Tipo:</span>
              <v-chip
                :color="isCreateMode ? 
                  (createObjectType === 'predio' ? 'primary' : 'secondary') :
                  (selectedObject?.celula.tipo === 'predio' ? 'primary' : 'secondary')"
                size="small"
                variant="flat"
              >
                {{ isCreateMode ? 
                  (createObjectType === 'predio' ? 'Prédio' : 'Rua') :
                  (selectedObject?.celula.tipo === 'predio' ? 'Prédio' : 'Rua') }}
              </v-chip>
            </div>
            
            <div v-if="!isCreateMode && selectedObject?.celula.tipo === 'predio'" class="d-flex justify-space-between mb-1">
              <span class="text-body-2 text-medium-emphasis">Rua:</span>
              <v-chip
                v-if="localRuaId"
                :color="'secondary'"
                size="x-small"
                variant="flat"
              >
                {{ ruas.find(r => r.id === localRuaId)?.nome || 'Carregando...' }}
              </v-chip>
              <span v-else class="text-body-2 text-medium-emphasis">Sem rua</span>
            </div>

            <div v-if="!isCreateMode" class="d-flex justify-space-between mb-1">
              <span class="text-body-2 text-medium-emphasis">Posição Original:</span>
              <span class="text-body-2">({{ selectedObject?.originalPosition.x }}, {{ selectedObject?.originalPosition.y }})</span>
            </div>

            <div v-if="!isCreateMode" class="d-flex justify-space-between">
              <span class="text-body-2 text-medium-emphasis">Posição Atual:</span>
              <span class="text-body-2 font-weight-medium" :class="coordError ? 'text-error' : (editorStore.hasCoordinateChanges() ? 'text-warning' : 'text-success')">
                ({{ selectedObject?.celula.x }}, {{ selectedObject?.celula.y }})
                <v-icon
                  v-if="editorStore.hasCoordinateChanges()"
                  size="16"
                  class="ml-1"
                  color="warning"
                >
                  mdi-pencil
                </v-icon>
              </span>
            </div>
            
            <div v-if="isCreateMode && createObjectType === 'predio'" class="d-flex justify-space-between mb-1">
              <span class="text-body-2 text-medium-emphasis">Rua:</span>
              <v-chip
                v-if="localRuaId"
                :color="'secondary'"
                size="x-small"
                variant="flat"
              >
                {{ ruas.find(r => r.id === localRuaId)?.nome || 'Carregando...' }}
              </v-chip>
              <span v-else class="text-body-2 text-medium-emphasis">Sem rua</span>
            </div>

            <div v-if="isCreateMode" class="d-flex justify-space-between">
              <span class="text-body-2 text-medium-emphasis">{{ createObjectPositions?.length === 1 ? 'Posição:' : 'Posições:' }}</span>
              <span class="text-body-2 font-weight-medium text-success">
                {{ createObjectPositions?.length || 0 }} {{ createObjectPositions?.length === 1 ? 'célula selecionada' : 'células selecionadas' }}
              </span>
            </div>
          </v-card-text>
        </v-card>

        <!-- Ações -->
        <div class="d-flex gap-2">
          <v-btn
            color="primary"
            variant="flat"
            :loading="carregando"
            :disabled="isCreateMode ? (!localNome.trim() || !localCodigo.trim()) : !!coordError"
            @click="salvarAlteracoes"
            :prepend-icon="isCreateMode ? 'mdi-plus' : 'mdi-content-save'"
            block
          >
            {{ isCreateMode ? 'Criar' : 'Salvar' }}
          </v-btn>
        </div>
        
        <div class="mt-2">
          <v-btn
            variant="outlined"
            color="grey"
            @click="cancelarEdicao"
            :disabled="carregando"
            prepend-icon="mdi-cancel"
            block
          >
            Cancelar
          </v-btn>
        </div>
        
        <!-- Dica de ajuda -->
        <div class="mt-4">
          <v-alert
            type="info"
            variant="tonal"
            density="compact"
          >
            <v-icon start>mdi-lightbulb-outline</v-icon>
            <div class="text-caption">
              <span v-if="isCreateMode">
                O {{ createObjectType === 'predio' ? 'prédio' : 'rua' }} será criado na {{ createObjectPositions?.length === 1 ? 'célula' : 'área' }} selecionada. 
                Preencha nome e código únicos.
              </span>
              <span v-else>
                As alterações de coordenadas são aplicadas em tempo real no canvas. 
                Use "Salvar" para confirmar todas as mudanças.
              </span>
            </div>
          </v-alert>
        </div>
      </v-form>
    </div>

    <!-- Estado vazio (não deveria aparecer) -->
    <div v-else class="pa-4 text-center">
      <v-icon icon="mdi-information-outline" size="48" class="mb-2 text-medium-emphasis" />
      <div class="text-body-1 text-medium-emphasis">
        Nenhum elemento selecionado
      </div>
    </div>

    <!-- Divider para separar do rodapé -->
    <v-divider class="mt-auto" />

    <!-- Rodapé com informações de ajuda -->
    <div class="pa-3">
      <div class="text-caption text-medium-emphasis text-center">
        <v-icon icon="mdi-information-outline" size="14" class="mr-1" />
        Clique em um elemento no canvas para editá-lo
      </div>
      <div class="text-caption text-medium-emphasis text-center mt-1">
        <v-icon icon="mdi-cursor-move" size="14" class="mr-1" />
        Mudanças de posição são aplicadas em tempo real
      </div>
    </div>
  </v-navigation-drawer>
</template>

<style scoped>
.editing-sidebar {
  z-index: 1000;
}

.border-b {
  border-bottom: 1px solid rgb(var(--v-theme-on-surface), 0.12);
}

:deep(.v-navigation-drawer__content) {
  display: flex;
  flex-direction: column;
  height: 100%;
}
</style>