<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import axios from 'axios'
import { formatarData } from '@/utils/formatters'

const props = defineProps<{
  open: boolean,
  item: any,
  origemMovimentacao?: any,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados da saída
const quantidade = ref('')
const observacao = ref('')

// Controle
const carregando = ref(false)
const erro = ref('')

// Verificar se é seleção manual
const isSelecaoManual = computed(() => !!props.origemMovimentacao)

// Quantidade máxima disponível
const quantidadeMaxima = computed(() => {
  if (isSelecaoManual.value) {
    return props.origemMovimentacao?.saldo_disponivel || 0
  }
  return props.item?.quantidade_atual || 0
})

// Limpar formulário quando abrir
watch(() => props.open, (newVal) => {
  if (newVal) {
    quantidade.value = ''
    observacao.value = ''
    erro.value = ''
  }
})

const realizarSaida = async () => {
  if (!props.item) return

  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      produto_id: props.item.produto_id,
      apartamento_id: props.item.apartamento_id,
      tipo_movimentacao: 'saida',
      quantidade: parseInt(quantidade.value),
      observacao: observacao.value || ''
    }

    // Se origem manual foi fornecida, incluir no payload
    if (props.origemMovimentacao?.movimentacao_id) {
      payload.origem_movimentacao_id = props.origemMovimentacao.movimentacao_id
    }

    const response = await axios.post('http://localhost:3000/api/movimentacoes', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao realizar saída.'
    }
  } catch (e: any) {
    erro.value = e.response?.data || 'Erro ao realizar saída.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title class="d-flex align-center">
        <span>Saída de Produto</span>
        <v-chip v-if="isSelecaoManual" size="small" color="info" class="ml-2">Seleção Manual</v-chip>
        <v-chip v-else size="small" color="primary" class="ml-2">FIFO Automático</v-chip>
      </v-card-title>
      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <div v-if="item" class="mb-4">
          <p><strong>Produto:</strong> {{ item.produto_nome }}</p>
          <p><strong>Apartamento:</strong> {{ item.apartamento_nome }}</p>
          <p><strong>Quantidade Total Disponível:</strong> <v-chip color="success" size="small">{{ item.quantidade_atual }}</v-chip></p>
        </div>

        <!-- Informações da origem selecionada manualmente -->
        <v-alert v-if="isSelecaoManual && origemMovimentacao" type="info" variant="tonal" class="mb-4">
          <div class="text-subtitle-2 mb-2">📦 Origem Selecionada:</div>
          <div class="d-flex flex-column ga-1">
            <div><strong>Data de Entrada:</strong> {{ formatarData(origemMovimentacao.data_hora) }}</div>
            <div><strong>Lote:</strong> {{ origemMovimentacao.lote || 'N/A' }}</div>
            <div v-if="origemMovimentacao.data_validade">
              <strong>Validade:</strong> {{ formatarData(origemMovimentacao.data_validade) }}
            </div>
            <div><strong>Qtd Original:</strong> {{ origemMovimentacao.quantidade_original }}</div>
            <div><strong>Saldo Disponível:</strong> <v-chip size="x-small" color="success">{{ origemMovimentacao.saldo_disponivel }}</v-chip></div>
            <div><strong>Usuário Entrada:</strong> {{ origemMovimentacao.usuario_nome }}</div>
          </div>
        </v-alert>

        <v-text-field
          label="Quantidade a retirar"
          v-model="quantidade"
          type="number"
          required
          class="mb-2"
          :hint="`Disponível: ${quantidadeMaxima}`"
          :max="quantidadeMaxima"
          persistent-hint
        />

        <v-textarea
          label="Observação (opcional)"
          v-model="observacao"
          rows="3"
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="error" variant="flat" :loading="carregando" @click="realizarSaida">
          Registrar Saída
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
