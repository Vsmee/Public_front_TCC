<script setup lang="ts">
import { ref, computed } from 'vue'
import DialogCriarIntegracao from './DialogCriarIntegracao.vue'
import DialogEditarIntegracao from './DialogEditarIntegracao.vue'
import DialogExcluirIntegracao from './DialogExcluirIntegracao.vue'
import DialogVisualizarToken from './DialogVisualizarToken.vue'
import { formatarData } from '@/utils/formatters'
import { PlusIcon, KeyIcon, PencilIcon, TrashIcon } from 'vue-tabler-icons'

interface Integracao {
  id: number
  endpoint: string
  status: string
  ultimo_sync: string
}

const props = defineProps<{
  integracoes: Integracao[]
  carregando: boolean
}>()

const emit = defineEmits<{
  atualizar: [mensagem?: string]
}>()

const busca = ref('')
const dialogCriar = ref(false)
const dialogEditar = ref(false)
const dialogExcluir = ref(false)
const dialogToken = ref(false)
const integracaoSelecionada = ref<Integracao | null>(null)

const headers = [
  { title: 'Endpoint', value: 'endpoint', sortable: true },
  { title: 'Status', value: 'status', sortable: true },
  { title: 'Último Uso', value: 'ultimo_sync', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false, align: 'center' as const, width: '200px' }
]

const integracoesFiltradas = computed(() => {
  if (!busca.value) return props.integracoes
  return props.integracoes.filter(i =>
    i.endpoint.toLowerCase().includes(busca.value.toLowerCase())
  )
})

// Dialogs
const abrirDialogCriar = () => {
  dialogCriar.value = true
}

const abrirDialogEditar = (integracao: Integracao) => {
  integracaoSelecionada.value = integracao
  dialogEditar.value = true
}

const abrirDialogExcluir = (integracao: Integracao) => {
  integracaoSelecionada.value = integracao
  dialogExcluir.value = true
}

const abrirDialogToken = (integracao: Integracao) => {
  integracaoSelecionada.value = integracao
  dialogToken.value = true
}

const getStatusColor = (status: string) => {
  return status === 'ativo' ? 'success' : 'grey'
}

const getStatusIcon = (status: string) => {
  return status === 'ativo' ? 'mdi-check-circle' : 'mdi-pause-circle'
}
</script>

<template>
  <div class="pa-4">
    <!-- Filtros e Ações -->
    <v-card variant="outlined" class="mb-4">
      <v-card-text>
        <v-row dense align="center">
          <v-col cols="auto" class="flex-grow-1">
            <!-- Spacer -->
          </v-col>

          <v-col cols="auto">
            <v-text-field
              v-model="busca"
              label="Buscar por endpoint"
              density="compact"
              variant="outlined"
              hide-details
              prepend-inner-icon="mdi-magnify"
              clearable
              style="min-width: 300px"
            />
          </v-col>

          <v-col cols="auto">
            <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
              <PlusIcon size="20" /> Nova Integração
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Tabela -->
    <v-data-table
      :headers="headers"
      :items="integracoesFiltradas"
      :loading="carregando"
      :items-per-page="10"
      class="elevation-1 rounded"
    >
      <!-- Status -->
      <template #item.status="{ item }">
        <v-chip
          :color="getStatusColor(item.status)"
          :prepend-icon="getStatusIcon(item.status)"
          size="small"
        >
          {{ item.status === 'ativo' ? 'Ativo' : 'Inativo' }}
        </v-chip>
      </template>

      <!-- Último Uso -->
      <template #item.ultimo_sync="{ item }">
        {{ formatarData(item.ultimo_sync) }}
      </template>

      <!-- Ações -->
      <template #item.acoes="{ item }">
        <v-btn
          variant="text"
          size="small"
          color="primary"
          @click="abrirDialogToken(item)"
          title="Gerar Token"
        >
          <KeyIcon size="20" />
        </v-btn>
        <v-btn
          variant="text"
          size="small"
          color="warning"
          @click="abrirDialogEditar(item)"
          title="Editar"
        >
          <PencilIcon size="20" />
        </v-btn>
        <v-btn
          variant="text"
          size="small"
          color="error"
          @click="abrirDialogExcluir(item)"
          title="Excluir"
        >
          <TrashIcon size="20" />
        </v-btn>
      </template>

      <!-- Sem dados -->
      <template #no-data>
        <div class="text-center pa-4">
          <v-icon size="48" color="grey">mdi-api-off</v-icon>
          <p class="text-h6 mt-2">Nenhuma integração cadastrada</p>
          <p class="text-body-2 text-grey">Clique em "Nova Integração" para começar</p>
        </div>
      </template>
    </v-data-table>

    <!-- Dialogs -->
    <DialogCriarIntegracao
      v-model="dialogCriar"
      @criado="emit('atualizar', 'Integração criada com sucesso!')"
    />

    <DialogEditarIntegracao
      v-model="dialogEditar"
      :integracao="integracaoSelecionada"
      @atualizado="emit('atualizar', 'Integração atualizada com sucesso!')"
    />

    <DialogExcluirIntegracao
      v-model="dialogExcluir"
      :integracao="integracaoSelecionada"
      @excluido="emit('atualizar', 'Integração excluída com sucesso!')"
    />

    <DialogVisualizarToken
      v-model="dialogToken"
      :integracao="integracaoSelecionada"
    />
  </div>
</template>
