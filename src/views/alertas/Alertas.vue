<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useAlertasStore } from '@/views/visualizacao/stores/alertasStore'
import { useAlertas } from '@/views/visualizacao/composables/useAlertas'
import DialogCriarAlerta from './components/DialogCriarAlerta.vue'
import DialogEditarAlerta from './components/DialogEditarAlerta.vue'
import DialogExcluirAlerta from './components/DialogExcluirAlerta.vue'
import BaseToast from '@/components/BaseToast.vue'
import type { RegraAlerta } from '@/types/alertas'
import { PlusIcon, PencilIcon, TrashIcon } from 'vue-tabler-icons'

const alertasStore = useAlertasStore()
const { buscarRegras, toggleStatusRegra, getRotulo, getSeveridadeRotulo, getSeveridadeColor, getTipoColor } = useAlertas()

const busca = ref('')
const mostrarInativas = ref(false)
const mensagemToast = ref('')
const atualizandoStatus = ref<Record<number, boolean>>({})

// Dialogs
const dialogCriar = ref(false)
const dialogEditar = ref(false)
const dialogExcluir = ref(false)
const regraSelecionada = ref<RegraAlerta | null>(null)

onMounted(async () => {
  await buscarRegras()
})

const headers = [
  { title: '#', value: 'id', sortable: true },
  { title: 'Nome', value: 'nome', sortable: true },
  { title: 'Tipo', value: 'tipo', sortable: true },
  { title: 'Severidade', value: 'severidade', sortable: true },
  { title: 'Criado em', value: 'criado_em', sortable: true },
  { title: 'Status', value: 'ativo', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false }
]

const regrasFiltradas = computed(() => {
  let regras = mostrarInativas.value
    ? alertasStore.regras
    : alertasStore.regrasAtivas

  return regras
})

const toggleMostrarInativas = () => {
  // Já está reativo via computed
}

const handleToggleStatus = async (regraId: number, novoStatus: boolean | null) => {
  if (novoStatus === null) return

  atualizandoStatus.value[regraId] = true
  try {
    await toggleStatusRegra(regraId, novoStatus)
    mensagemToast.value = `Regra ${novoStatus ? 'ativada' : 'desativada'} com sucesso!`
  } catch (error) {
    mensagemToast.value = 'Erro ao atualizar status da regra'
  } finally {
    atualizandoStatus.value[regraId] = false
  }
}

const abrirDialogCriar = () => {
  dialogCriar.value = true
}

const fecharDialogCriar = () => {
  dialogCriar.value = false
}

const regraCriada = async () => {
  await buscarRegras()
  mensagemToast.value = 'Regra criada com sucesso!'
}

const abrirDialogEditar = (regra: RegraAlerta) => {
  regraSelecionada.value = regra
  dialogEditar.value = true
}

const fecharDialogEditar = () => {
  dialogEditar.value = false
  regraSelecionada.value = null
}

const regraEditada = async () => {
  await buscarRegras()
  mensagemToast.value = 'Regra atualizada com sucesso!'
}

const abrirDialogExcluir = (regra: RegraAlerta) => {
  regraSelecionada.value = regra
  dialogExcluir.value = true
}

const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  regraSelecionada.value = null
}

const regraExcluida = async () => {
  await buscarRegras()
  mensagemToast.value = 'Regra excluída com sucesso!'
}

const formatarData = (data: string) => {
  return new Date(data).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatarParametros = (parametros: any): string => {
  const params = []
  if (parametros.dias_limite) params.push(`${parametros.dias_limite} dias`)
  if (parametros.qtd_maxima) params.push(`Max: ${parametros.qtd_maxima}`)
  if (parametros.qtd_min) params.push(`Min: ${parametros.qtd_min}`)
  if (parametros.qtd_max) params.push(`Max: ${parametros.qtd_max}`)
  if (parametros.dias_janela) params.push(`Janela: ${parametros.dias_janela} dias`)
  return params.join(' | ') || 'Sem parâmetros'
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="alertasStore.erroRegras" type="error" class="mb-4">
      {{ alertasStore.erroRegras }}
    </v-alert>

    <v-progress-circular
      v-if="alertasStore.carregandoRegras"
      indeterminate
      color="primary"
    />

    <v-data-table
      :headers="headers"
      :items="regrasFiltradas"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            Regras de Alerta
            <v-chip
              color="success"
              size="small"
              class="ml-2"
            >
              {{ alertasStore.regrasAtivas.length }} ativas
            </v-chip>
          </v-toolbar-title>

          <v-spacer />

          <v-switch
            v-model="mostrarInativas"
            @update:model-value="toggleMostrarInativas"
            color="warning"
            density="compact"
            hide-details
            class="mr-4"
          >
            <template #label>
              <span class="text-caption">Mostrar inativas</span>
            </template>
          </v-switch>

          <v-text-field
            v-model="busca"
            label="Buscar regra"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px"
          />

          <v-btn
            color="primary"
            rounded="lg"
            variant="flat"
            @click="abrirDialogCriar"
          >
            <PlusIcon size="20" /> Nova Regra
          </v-btn>
        </v-toolbar>
      </template>

      <template #item.tipo="{ item }">
        <v-chip
          :color="getTipoColor(item.tipo_alerta)"
          size="small"
        >
          {{ getRotulo(item.tipo_alerta) }}
        </v-chip>
      </template>

      <template #item.severidade="{ item }">
        <v-chip
          :color="getSeveridadeColor(item.severidade_padrao)"
          size="small"
        >
          {{ getSeveridadeRotulo(item.severidade_padrao) }}
        </v-chip>
      </template>

      <template #item.ativo="{ item }">
        <v-switch
          :model-value="item.ativo"
          @update:model-value="handleToggleStatus(item.id, $event)"
          color="success"
          density="compact"
          hide-details
          :loading="atualizandoStatus[item.id]"
        >
          <template #label>
            <span class="text-caption">{{ item.ativo ? 'Ativa' : 'Inativa' }}</span>
          </template>
        </v-switch>
      </template>

      <template #item.criado_em="{ item }">
        {{ formatarData(item.criado_em) }}
      </template>

      <template #item.acoes="{ item }">
        <v-btn icon variant="text" @click="abrirDialogEditar(item)">
          <PencilIcon size="18" />
        </v-btn>
        <v-btn icon variant="text" color="error" @click="abrirDialogExcluir(item)">
          <TrashIcon size="18" />
        </v-btn>
      </template>

      <template #no-data>
        <v-alert type="info" class="ma-4">
          Nenhuma regra de alerta cadastrada.
        </v-alert>
      </template>
    </v-data-table>

    <!-- Dialogs -->
    <DialogCriarAlerta
      :open="dialogCriar"
      @close="fecharDialogCriar"
      @created="regraCriada"
    />

    <DialogEditarAlerta
      :open="dialogEditar"
      :regra="regraSelecionada"
      @close="fecharDialogEditar"
      @updated="regraEditada"
    />

    <DialogExcluirAlerta
      :open="dialogExcluir"
      :regra="regraSelecionada"
      @close="fecharDialogExcluir"
      @deleted="regraExcluida"
    />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
