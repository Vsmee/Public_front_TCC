<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useNavegacaoStore } from '../stores/navegacaoStore'
import { useHistoricoStore } from '../stores/historicoStore'
import { useHistorico } from '../composables/useHistorico'
import WarehouseToolbar from './WarehouseToolbar.vue'
import { RoadIcon, BuildingIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from 'vue-tabler-icons'

interface Props {
  hasData?: boolean
  editMode?: boolean
  modoHistorico?: boolean
  mapaCalorAtivo?: boolean
  alertasAtivo?: boolean
  totalAlertas?: number
  showToolbar?: boolean

  // Configurações da toolbar
  showFileMenu?: boolean
  showHistorico?: boolean
  showMapaCalor?: boolean
  showAlertas?: boolean
  showEditMode?: boolean
  showCreateButtons?: boolean

  canCreateObjects?: boolean
  canDeleteObjects?: boolean
  areaSelectionActive?: boolean
  selectedArea?: {startX: number, startY: number, endX: number, endY: number} | null
  isAreaSelectionValid?: boolean
  hasObjectsInSelectedArea?: boolean
  objectsCount?: number
  salvandoPosicao?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  hasData: false,
  editMode: false,
  modoHistorico: false,
  mapaCalorAtivo: false,
  alertasAtivo: false,
  totalAlertas: 0,
  showToolbar: false,

  // Defaults da toolbar (quando não especificado, usa false)
  showFileMenu: false,
  showHistorico: false,
  showMapaCalor: false,
  showAlertas: false,
  showEditMode: false,
  showCreateButtons: false,

  canCreateObjects: false,
  canDeleteObjects: false,
  areaSelectionActive: false,
  selectedArea: null,
  isAreaSelectionValid: false,
  hasObjectsInSelectedArea: false,
  objectsCount: 0,
  salvandoPosicao: false
})

const emit = defineEmits<{
  openImportDialog: []
  cancelImport: []
  confirmImport: []
  exportLayout: []
  toggleHistorico: []
  toggleEditMode: []
  toggleMapaCalor: []
  toggleAlertas: []
  createStreet: []
  createBuilding: []
  deleteObjects: []
  clearAreaSelection: []
}>()

// Computed para indicadores de seleção
const areaWidth = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endX - props.selectedArea.startX) + 1
})

const areaHeight = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endY - props.selectedArea.startY) + 1
})

const router = useRouter()
const navegacaoStore = useNavegacaoStore()
const historicoStore = useHistoricoStore()
const { getCorTipo, getIconeTipo } = useHistorico()

// Definir ícones para cada tipo
const getIconForType = (tipo: string) => {
  switch (tipo) {
    case 'deposito':
      return 'mdi-warehouse'
    case 'rua':
      return 'mdi-road'
    case 'predio':
      return 'mdi-domain'
    case 'apartamento':
      return 'mdi-home'
    default:
      return 'mdi-circle'
  }
}

// Função para navegar para um item específico
const navegarPara = (item: any, index: number) => {
  if (item.url) {
    // Usar a função apropriada do store para manter estado consistente
    if (index === 0) {
      // Primeiro item é sempre o depósito
      navegacaoStore.voltarPara('deposito', router)
    } else if (index === 1 && item.tipo === 'rua') {
      navegacaoStore.voltarPara('rua', router)
    } else if (item.tipo === 'predio') {
      navegacaoStore.voltarPara('predio', router)
    } else {
      // Para outros casos, usar navegação direta
      router.push(item.url)
    }
  }
}

// Verificar se é o último item (não clicável)
const isLastItem = (index: number) => {
  return index === navegacaoStore.breadcrumb.length - 1
}
</script>

<template>
  <v-card
    v-if="navegacaoStore.breadcrumb.length > 0"
    flat
    color="grey-lighten-5"
    class="mb-4 navigation-breadcrumb"
  >
    <v-card-text class="py-3">
      <!-- Linha principal: Breadcrumb + Toolbar -->
      <div class="d-flex align-center">
        <!-- Breadcrumb items customizado -->
        <div class="d-flex align-center breadcrumb-container">
          <div
            v-for="(item, index) in navegacaoStore.breadcrumb"
            :key="item.id"
            class="d-flex align-center"
          >
            <!-- Ícone do tipo -->
            <v-icon
              :color="isLastItem(index) ? 'primary' : 'grey'"
              size="small"
              class="me-1"
            >
              {{ getIconForType(item.tipo) }}
            </v-icon>

            <!-- Nome do item -->
            <span
              v-if="isLastItem(index)"
              class="text-primary font-weight-medium"
            >
              {{ item.nome }}
            </span>

            <v-btn
              v-else
              variant="text"
              size="small"
              color="grey-darken-1"
              class="text-none pa-0 breadcrumb-link"
              @click="navegarPara(item, index)"
            >
              {{ item.nome }}
            </v-btn>

            <!-- Separador -->
            <v-icon
              v-if="!isLastItem(index)"
              size="small"
              color="grey"
              class="mx-1"
            >
              mdi-chevron-right
            </v-icon>
          </div>
        </div>

        <!-- Mini Toolbar do Histórico (quando tem rastreamento ativo) -->
        <template v-if="historicoStore.temRastreamento && historicoStore.isHistoricoAtivo">
          <v-divider vertical class="mx-4" style="height: 24px" />

          <div class="mini-toolbar-historico">
            <v-btn
              variant="outlined"
              size="small"
              class="mini-toolbar-btn"
              @click="historicoStore.toggleDropdown()"
            >
              <ChevronLeftIcon :size="16" class="me-1" />
              <span class="text-caption">
                {{ historicoStore.progresso }}
              </span>
              <v-chip
                :color="getCorTipo(historicoStore.movimentacaoAtual?.tipo_movimentacao || '')"
                size="x-small"
                class="mx-2"
              >
                {{ historicoStore.movimentacaoAtual?.tipo_movimentacao.toUpperCase() }}
              </v-chip>
              <span class="font-weight-bold">
                {{ (historicoStore.movimentacaoAtual?.quantidade ?? 0) > 0 ? '+' : '' }}{{ historicoStore.movimentacaoAtual?.quantidade ?? 0 }}
              </span>
              <ChevronRightIcon :size="16" class="ms-1" />
            </v-btn>

            <!-- Botões de navegação -->
            <v-btn
              icon
              size="x-small"
              variant="text"
              :disabled="!historicoStore.podeVoltar"
              @click.stop="historicoStore.voltar()"
              class="ms-1"
            >
              <ChevronLeftIcon :size="16" />
            </v-btn>

            <v-btn
              icon
              size="x-small"
              variant="text"
              :disabled="!historicoStore.podeAvancar"
              @click.stop="historicoStore.avancar()"
            >
              <ChevronRightIcon :size="16" />
            </v-btn>

            <!-- Botão fechar -->
            <v-btn
              icon
              size="x-small"
              variant="text"
              color="error"
              @click.stop="historicoStore.desativarHistorico()"
              class="ms-2"
            >
              <XIcon :size="16" />
            </v-btn>
          </div>
        </template>

        <!-- Toolbar Actions (se showToolbar for true) -->
        <template v-if="showToolbar">
          <v-divider vertical class="mx-4" style="height: 24px" />

          <WarehouseToolbar
            :show-file-menu="showFileMenu"
            :show-historico="showHistorico"
            :show-mapa-calor="showMapaCalor"
            :show-alertas="showAlertas"
            :show-edit-mode="showEditMode"
            :show-create-buttons="showCreateButtons"
            :has-data="hasData"
            :edit-mode="editMode"
            :modo-historico="modoHistorico"
            :mapa-calor-ativo="mapaCalorAtivo"
            :alertas-ativo="alertasAtivo"
            :total-alertas="totalAlertas"
            :can-create-objects="canCreateObjects"
            :can-delete-objects="canDeleteObjects"
            :area-selection-active="areaSelectionActive"
            :selected-area="selectedArea"
            :is-area-selection-valid="isAreaSelectionValid"
            :has-objects-in-selected-area="hasObjectsInSelectedArea"
            :objects-count="objectsCount"
            :salvando-posicao="salvandoPosicao"
            create-button-label1="Criar Rua"
            create-button-label2="Criar Prédio"
            :create-button-icon1="RoadIcon"
            :create-button-icon2="BuildingIcon"
            @open-import-dialog="emit('openImportDialog')"
            @cancel-import="emit('cancelImport')"
            @confirm-import="emit('confirmImport')"
            @export-layout="emit('exportLayout')"
            @toggle-historico="emit('toggleHistorico')"
            @toggle-edit-mode="emit('toggleEditMode')"
            @toggle-mapa-calor="emit('toggleMapaCalor')"
            @toggle-alertas="emit('toggleAlertas')"
            @create-object1="emit('createStreet')"
            @create-object2="emit('createBuilding')"
            @delete-objects="emit('deleteObjects')"
            @clear-area-selection="emit('clearAreaSelection')"
          />
        </template>

        <v-spacer v-else />

        <!-- Botão de voltar -->
        <v-btn
          v-if="navegacaoStore.breadcrumb.length > 1"
          variant="outlined"
          size="small"
          color="primary"
          prepend-icon="mdi-arrow-left"
          @click="router.back()"
          class="ms-4"
        >
          Voltar
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.navigation-breadcrumb :deep(.v-breadcrumbs) {
  padding: 0;
}

.navigation-breadcrumb :deep(.v-breadcrumbs-item) {
  font-size: 0.875rem;
}

.navigation-breadcrumb :deep(.v-breadcrumbs-divider) {
  margin: 0 8px;
}

.breadcrumb-container {
  flex-shrink: 0;
}

.breadcrumb-link {
  min-width: auto !important;
  height: auto !important;
}

.mini-toolbar-historico {
  display: flex;
  align-items: center;
  gap: 4px;
}

.mini-toolbar-btn {
  text-transform: none !important;
  font-weight: 500;
}
</style>