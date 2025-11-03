<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import axios from 'axios'
import { useAlertas } from '@/views/visualizacao/composables/useAlertas'

import type { TipoAlerta, SeveridadeAlerta } from '@/types/alertas'

interface Props {
  open: boolean
}

interface Deposito {
  id: number
  nome: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  created: []
}>()

const { criarRegra } = useAlertas()

const BASE_URL = 'http://localhost:3000/api'

const getToken = (): string => {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  return user.token || ''
}

const form = ref({
  deposito_id: null as number | null,
  nome: '',
  descricao: '',
  tipo_alerta: '' as TipoAlerta | '',
  severidade_padrao: 'atencao' as SeveridadeAlerta,
  ativo: true,
  parametros: {} as any
})

const depositos = ref<Deposito[]>([])
const carregandoDepositos = ref(false)
const salvando = ref(false)
const erro = ref('')

const tiposDisponiveis = [
  { value: 'validade', title: 'Validade' },
  { value: 'lotacao', title: 'Lotação' },
  { value: 'dwell_estoque', title: 'Tempo no Estoque' },
  { value: 'dwell_endereco', title: 'Tempo no Endereço' },
  { value: 'movimentacoes', title: 'Movimentações por Apartamento' }
]

const severidadesDisponiveis = [
  { value: 'atencao', title: 'Atenção' },
  { value: 'alta', title: 'Alta' },
  { value: 'critica', title: 'Crítica' }
]

// Buscar depósitos
const buscarDepositos = async () => {
  carregandoDepositos.value = true
  try {
    const response = await axios.get(`${BASE_URL}/depositos`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    depositos.value = response.data
  } catch (error: any) {
    erro.value = 'Erro ao carregar depósitos'
  } finally {
    carregandoDepositos.value = false
  }
}

onMounted(() => {
  buscarDepositos()
})

// Resetar form quando dialog abre
watch(() => props.open, (isOpen) => {
  if (isOpen) {
    form.value = {
      deposito_id: null,
      nome: '',
      descricao: '',
      tipo_alerta: '' as TipoAlerta | '',
      severidade_padrao: 'atencao',
      ativo: true,
      parametros: {}
    }
    erro.value = ''
  }
})

// Atualizar parametros baseado no tipo selecionado
watch(() => form.value.tipo_alerta, (novoTipo) => {
  if (novoTipo === 'validade') {
    form.value.parametros = { dias_limite: 7 }
  } else if (novoTipo === 'lotacao') {
    form.value.parametros = { quantidade_maxima: 100 }
  } else if (novoTipo === 'dwell_estoque') {
    form.value.parametros = { dias_limite: 30 }
  } else if (novoTipo === 'dwell_endereco') {
    form.value.parametros = { dias_limite: 30 }
  } else if (novoTipo === 'movimentacoes') {
    form.value.parametros = { qtd_min: 0, qtd_max: 100, dias_janela: 30 }
  }
})

const handleSalvar = async () => {
  if (!form.value.deposito_id || !form.value.nome || !form.value.tipo_alerta) {
    erro.value = 'Preencha todos os campos obrigatórios'
    return
  }

  salvando.value = true
  erro.value = ''

  try {
    await criarRegra({
      deposito_id: form.value.deposito_id,
      nome: form.value.nome,
      descricao: form.value.descricao,
      tipo_alerta: form.value.tipo_alerta as TipoAlerta,
      severidade_padrao: form.value.severidade_padrao,
      ativo: form.value.ativo,
      parametros: form.value.parametros
    })

    emit('created')
    emit('close')
  } catch (error: any) {
    erro.value = error.message || 'Erro ao criar regra'
  } finally {
    salvando.value = false
  }
}

const handleFechar = () => {
  emit('close')
}
</script>

<template>
  <v-dialog :model-value="open" max-width="600" persistent>
    <v-card>
      <v-card-title class="d-flex justify-space-between align-center pa-4 bg-primary">
        <span class="text-h6 text-white">Nova Regra de Alerta</span>
        <v-btn
          variant="text"
          size="small"
          color="white"
          @click="handleFechar"
        >
          Cancelar
        </v-btn>
      </v-card-title>

      <v-card-text class="pa-4">
        <v-alert v-if="erro" type="error" class="mb-4">
          {{ erro }}
        </v-alert>

        <v-form @submit.prevent="handleSalvar">
          <v-select
            v-model="form.deposito_id"
            :items="depositos"
            item-title="nome"
            item-value="id"
            label="Depósito *"
            variant="outlined"
            density="comfortable"
            class="mb-3"
            :loading="carregandoDepositos"
            required
          />

          <v-text-field
            v-model="form.nome"
            label="Nome da Regra *"
            variant="outlined"
            density="comfortable"
            class="mb-3"
            required
          />

          <v-textarea
            v-model="form.descricao"
            label="Descrição (opcional)"
            variant="outlined"
            density="comfortable"
            rows="2"
            class="mb-3"
          />

          <v-select
            v-model="form.tipo_alerta"
            :items="tiposDisponiveis"
            label="Tipo de Alerta *"
            variant="outlined"
            density="comfortable"
            class="mb-3"
            required
          />

          <v-select
            v-model="form.severidade_padrao"
            :items="severidadesDisponiveis"
            label="Severidade *"
            variant="outlined"
            density="comfortable"
            class="mb-3"
            required
          />

          <!-- Parâmetros dinâmicos baseados no tipo -->
          <div v-if="form.tipo_alerta === 'validade'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.dias_limite"
              label="Dias Limite"
              type="number"
              variant="outlined"
              density="comfortable"
              hint="Alertar quando o produto vencer em X dias"
              persistent-hint
            />
          </div>

          <div v-if="form.tipo_alerta === 'lotacao'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.quantidade_maxima"
              label="Quantidade Máxima"
              type="number"
              variant="outlined"
              density="comfortable"
              hint="Alertar quando a quantidade ultrapassar este limite"
              persistent-hint
            />
          </div>

          <div v-if="form.tipo_alerta === 'dwell_estoque'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.dias_limite"
              label="Dias Limite no Estoque"
              type="number"
              variant="outlined"
              density="comfortable"
              hint="Alertar quando o produto estiver há mais de X dias no estoque"
              persistent-hint
            />
          </div>

          <div v-if="form.tipo_alerta === 'dwell_endereco'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.dias_limite"
              label="Dias Limite no Endereço"
              type="number"
              variant="outlined"
              density="comfortable"
              hint="Alertar quando o produto estiver há mais de X dias no mesmo endereço"
              persistent-hint
            />
          </div>

          <div v-if="form.tipo_alerta === 'movimentacoes'" class="mb-3">
            <v-row>
              <v-col cols="6">
                <v-text-field
                  v-model.number="form.parametros.qtd_min"
                  label="Movimentações Mínimas"
                  type="number"
                  variant="outlined"
                  density="comfortable"
                />
              </v-col>
              <v-col cols="6">
                <v-text-field
                  v-model.number="form.parametros.qtd_max"
                  label="Movimentações Máximas"
                  type="number"
                  variant="outlined"
                  density="comfortable"
                />
              </v-col>
            </v-row>
            <v-text-field
              v-model.number="form.parametros.dias_janela"
              label="Janela de Dias"
              type="number"
              variant="outlined"
              density="comfortable"
              hint="Período de análise em dias"
              persistent-hint
            />
          </div>

          <v-switch
            v-model="form.ativo"
            label="Ativar regra imediatamente"
            color="success"
            hide-details
          />
        </v-form>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="handleFechar"
          :disabled="salvando"
        >
          Cancelar
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          @click="handleSalvar"
          :loading="salvando"
        >
          Criar Regra
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
