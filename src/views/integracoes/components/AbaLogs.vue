<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import axios from 'axios'
import { formatarData } from '@/utils/formatters'

interface Integracao {
  id: number
  endpoint: string
}

interface Log {
  id: number
  client_id: number
  endpoint: string
  method: string
  status_code: number
  received_at: string
  headers_sanitized: any
  payload_json: any
  payload_hash: string
  ip_origem: string
  duration_ms: number
  error_message: string | null
  payload_truncated: boolean
}

const props = defineProps<{
  integracoes: Integracao[]
}>()

const integracaoSelecionada = ref<number | null>(null)
const dataInicio = ref('')
const dataFim = ref('')
const statusCode = ref<number | null>(null)
const logs = ref<Log[]>([])
const carregando = ref(false)
const totalLogs = ref(0)
const page = ref(1)
const itemsPerPage = ref(25)

const headers = [
  { title: '', value: 'data-table-expand', width: 50 },
  { title: 'Data/Hora', value: 'received_at', sortable: false },
  { title: 'Endpoint', value: 'endpoint', sortable: false },
  { title: 'Método', value: 'method', sortable: false },
  { title: 'Status', value: 'status_code', sortable: false },
  { title: 'Duração', value: 'duration_ms', sortable: false },
  { title: 'IP', value: 'ip_origem', sortable: false }
]

const statusOptions = [
  { title: 'Todos', value: null },
  { title: '2xx - Sucesso', value: 200 },
  { title: '4xx - Erro Cliente', value: 400 },
  { title: '5xx - Erro Servidor', value: 500 }
]

// Watchers para recarregar logs quando filtros mudarem
watch([integracaoSelecionada, dataInicio, dataFim, statusCode, page, itemsPerPage], () => {
  if (integracaoSelecionada.value) {
    buscarLogs()
  }
})

const buscarLogs = async () => {
  if (!integracaoSelecionada.value) {
    logs.value = []
    return
  }

  carregando.value = true

  try {
    const params: any = {
      limit: itemsPerPage.value
    }

    if (dataInicio.value) params.data_inicio = dataInicio.value
    if (dataFim.value) params.data_fim = dataFim.value
    if (statusCode.value) params.status_code = statusCode.value

    const response = await axios.get(
      `http://localhost:3000/api/integracoes/${integracaoSelecionada.value}/logs`,
      {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        },
        params
      }
    )

    logs.value = response.data.logs || []
    totalLogs.value = response.data.total || 0
  } catch (error) {
    logs.value = []
  } finally {
    carregando.value = false
  }
}

const limparFiltros = () => {
  dataInicio.value = ''
  dataFim.value = ''
  statusCode.value = null
  page.value = 1
}

const getStatusColor = (status: number) => {
  if (status >= 200 && status < 300) return 'success'
  if (status >= 400 && status < 500) return 'warning'
  if (status >= 500) return 'error'
  return 'grey'
}

const getStatusIcon = (status: number) => {
  if (status >= 200 && status < 300) return 'mdi-check-circle'
  if (status >= 400 && status < 500) return 'mdi-alert-circle'
  if (status >= 500) return 'mdi-close-circle'
  return 'mdi-help-circle'
}

const getMethodColor = (method: string) => {
  const colors: Record<string, string> = {
    GET: 'blue',
    POST: 'green',
    PUT: 'orange',
    DELETE: 'red',
    PATCH: 'purple'
  }
  return colors[method] || 'grey'
}

const formatarDataHora = (data: string) => {
  const d = new Date(data)
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const formatarJSON = (obj: any) => {
  if (!obj) return ''
  return JSON.stringify(obj, null, 2)
}
</script>

<template>
  <div class="pa-4">
    <!-- Filtros -->
    <v-card variant="outlined" class="mb-4">
      <v-card-text>
        <v-row dense>
          <v-col cols="12" md="3">
            <v-select
              v-model="integracaoSelecionada"
              :items="integracoes"
              item-title="endpoint"
              item-value="id"
              label="Integração *"
              variant="outlined"
              density="compact"
              prepend-inner-icon="mdi-api"
              hide-details
            >
              <template #no-data>
                <div class="pa-4 text-center text-grey">
                  Nenhuma integração cadastrada
                </div>
              </template>
            </v-select>
          </v-col>

          <v-col cols="12" md="2">
            <v-text-field
              v-model="dataInicio"
              label="Data Início"
              type="date"
              variant="outlined"
              density="compact"
              hide-details
              :disabled="!integracaoSelecionada"
            />
          </v-col>

          <v-col cols="12" md="2">
            <v-text-field
              v-model="dataFim"
              label="Data Fim"
              type="date"
              variant="outlined"
              density="compact"
              hide-details
              :disabled="!integracaoSelecionada"
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="statusCode"
              :items="statusOptions"
              label="Status HTTP"
              variant="outlined"
              density="compact"
              hide-details
              :disabled="!integracaoSelecionada"
            />
          </v-col>

          <v-col cols="12" md="2" class="d-flex align-center">
            <v-btn
              variant="outlined"
              block
              @click="limparFiltros"
              :disabled="!integracaoSelecionada"
            >
              Limpar Filtros
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Tabela de Logs -->
    <v-data-table
      :headers="headers"
      :items="logs"
      :loading="carregando"
      :items-per-page="itemsPerPage"
      show-expand
      class="elevation-1 rounded"
    >
      <!-- Data/Hora -->
      <template #item.received_at="{ item }">
        <span class="text-caption">{{ formatarDataHora(item.received_at) }}</span>
      </template>

      <!-- Endpoint -->
      <template #item.endpoint="{ item }">
        <span class="font-monospace text-caption">{{ item.endpoint }}</span>
      </template>

      <!-- Método -->
      <template #item.method="{ item }">
        <v-chip :color="getMethodColor(item.method)" size="small" label>
          {{ item.method }}
        </v-chip>
      </template>

      <!-- Status -->
      <template #item.status_code="{ item }">
        <v-chip
          :color="getStatusColor(item.status_code)"
          :prepend-icon="getStatusIcon(item.status_code)"
          size="small"
        >
          {{ item.status_code }}
        </v-chip>
      </template>

      <!-- Duração -->
      <template #item.duration_ms="{ item }">
        <span class="text-caption">{{ item.duration_ms }} ms</span>
      </template>

      <!-- IP -->
      <template #item.ip_origem="{ item }">
        <span class="text-caption font-monospace">{{ item.ip_origem }}</span>
      </template>

      <!-- Conteúdo Expandido -->
      <template #expanded-row="{ item }">
        <tr>
          <td :colspan="headers.length" class="pa-0">
            <v-card flat class="ma-2">
              <v-card-text>
                <v-row>
                  <!-- Payload JSON -->
                  <v-col cols="12" md="6">
                    <div class="text-subtitle-2 font-weight-bold mb-2">
                      <v-icon size="small" class="mr-1">mdi-code-json</v-icon>
                      Payload JSON
                    </div>
                    <v-card variant="outlined" class="bg-grey-lighten-5">
                      <v-card-text>
                        <pre class="text-caption font-monospace" style="overflow-x: auto; max-height: 300px">{{ formatarJSON(item.payload_json) }}</pre>
                      </v-card-text>
                    </v-card>
                    <v-alert v-if="item.payload_truncated" type="warning" variant="tonal" class="mt-2" density="compact">
                      <v-icon size="small" class="mr-1">mdi-alert</v-icon>
                      Payload truncado (excedeu 10KB)
                    </v-alert>
                  </v-col>

                  <!-- Headers & Metadata -->
                  <v-col cols="12" md="6">
                    <!-- Headers Sanitizados -->
                    <div class="text-subtitle-2 font-weight-bold mb-2">
                      <v-icon size="small" class="mr-1">mdi-file-document-outline</v-icon>
                      Headers
                    </div>
                    <v-card variant="outlined" class="bg-grey-lighten-5 mb-3">
                      <v-card-text>
                        <pre class="text-caption font-monospace" style="overflow-x: auto; max-height: 150px">{{ formatarJSON(item.headers_sanitized) }}</pre>
                      </v-card-text>
                    </v-card>

                    <!-- Erro (se houver) -->
                    <div v-if="item.error_message">
                      <div class="text-subtitle-2 font-weight-bold mb-2">
                        <v-icon size="small" class="mr-1">mdi-alert-circle</v-icon>
                        Mensagem de Erro
                      </div>
                      <v-alert type="error" variant="tonal" density="compact">
                        {{ item.error_message }}
                      </v-alert>
                    </div>

                    <!-- Hash -->
                    <div class="mt-3">
                      <div class="text-subtitle-2 font-weight-bold mb-2">
                        <v-icon size="small" class="mr-1">mdi-fingerprint</v-icon>
                        Hash SHA256
                      </div>
                      <v-text-field
                        :model-value="item.payload_hash"
                        readonly
                        variant="outlined"
                        density="compact"
                        hide-details
                        class="font-monospace text-caption"
                      />
                    </div>
                  </v-col>
                </v-row>
              </v-card-text>
            </v-card>
          </td>
        </tr>
      </template>

      <!-- Sem dados -->
      <template #no-data>
        <div class="text-center pa-8">
          <v-icon size="64" color="grey-lighten-1">mdi-text-box-search-outline</v-icon>
          <p class="text-h6 mt-4">
            {{ integracaoSelecionada ? 'Nenhum log encontrado' : 'Selecione uma integração' }}
          </p>
          <p class="text-body-2 text-grey">
            {{ integracaoSelecionada ? 'Tente ajustar os filtros de busca' : 'Escolha uma integração acima para visualizar os logs' }}
          </p>
        </div>
      </template>
    </v-data-table>
  </div>
</template>

<style scoped>
.font-monospace {
  font-family: 'Courier New', monospace;
}

pre {
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
}
</style>
