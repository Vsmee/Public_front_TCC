<script setup lang="ts">
import { ref, watch } from 'vue'
import { useAlertas } from '@/views/visualizacao/composables/useAlertas'
import type { RegraAlerta, TipoAlerta, SeveridadeAlerta } from '@/types/alertas'

interface Props {
  open: boolean
  regra: RegraAlerta | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  updated: []
}>()

const { atualizarRegra } = useAlertas()

const form = ref({
  nome: '',
  descricao: '',
  tipo_alerta: '' as TipoAlerta | '',
  severidade_padrao: 'atencao' as SeveridadeAlerta,
  ativo: true,
  parametros: {} as any
})

const salvando = ref(false)
const erro = ref('')

const severidadesDisponiveis = [
  { value: 'atencao', title: 'Atenção' },
  { value: 'alta', title: 'Alta' },
  { value: 'critica', title: 'Crítica' }
]

// Carregar dados da regra quando dialog abre
watch([() => props.open, () => props.regra], ([isOpen, regra]) => {
  if (isOpen && regra) {
    form.value = {
      nome: regra.nome,
      descricao: regra.descricao || '',
      tipo_alerta: regra.tipo_alerta,
      severidade_padrao: regra.severidade_padrao,
      ativo: regra.ativo,
      parametros: { ...regra.parametros }
    }
    erro.value = ''
  }
})

const handleSalvar = async () => {
  if (!props.regra) return

  if (!form.value.nome) {
    erro.value = 'Preencha todos os campos obrigatórios'
    return
  }

  salvando.value = true
  erro.value = ''

  try {
    await atualizarRegra(props.regra.id, {
      nome: form.value.nome,
      descricao: form.value.descricao,
      severidade_padrao: form.value.severidade_padrao,
      ativo: form.value.ativo,
      parametros: form.value.parametros
    })

    emit('updated')
    emit('close')
  } catch (error: any) {
    erro.value = error.message || 'Erro ao atualizar regra'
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
        <span class="text-h6 text-white">Editar Regra de Alerta</span>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          color="white"
          @click="handleFechar"
        />
      </v-card-title>

      <v-card-text class="pa-4">
        <v-alert v-if="erro" type="error" class="mb-4">
          {{ erro }}
        </v-alert>

        <v-form @submit.prevent="handleSalvar">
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
            />
          </div>

          <div v-if="form.tipo_alerta === 'lotacao'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.qtd_maxima"
              label="Quantidade Máxima"
              type="number"
              variant="outlined"
              density="comfortable"
            />
          </div>

          <div v-if="form.tipo_alerta === 'dwell_estoque'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.dias_limite"
              label="Dias Limite no Estoque"
              type="number"
              variant="outlined"
              density="comfortable"
            />
          </div>

          <div v-if="form.tipo_alerta === 'dwell_endereco'" class="mb-3">
            <v-text-field
              v-model.number="form.parametros.dias_limite"
              label="Dias Limite no Endereço"
              type="number"
              variant="outlined"
              density="comfortable"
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
            />
          </div>

          <v-switch
            v-model="form.ativo"
            label="Regra ativa"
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
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
