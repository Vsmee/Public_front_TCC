<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean,
  movimentacao: any,
  onClose: () => void,
  onCanceled: () => void
}>()

const carregando = ref(false)
const erro = ref('')
const motivo_cancelamento = ref('')

// Limpar ao abrir
watch(() => props.open, (newVal) => {
  if (newVal) {
    motivo_cancelamento.value = ''
    erro.value = ''
  }
})

const cancelarMovimentacao = async () => {
  if (!motivo_cancelamento.value.trim()) {
    erro.value = 'Motivo do cancelamento é obrigatório'
    return
  }

  erro.value = ''
  carregando.value = true

  try {
    const response = await axios.delete(
      `http://localhost:3000/api/movimentacoes/${props.movimentacao.id}`,
      {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        },
        data: {
          motivo_cancelamento: motivo_cancelamento.value
        }
      }
    )

    if (response.status >= 200 && response.status < 300) {
      props.onCanceled()
      props.onClose()
    } else {
      erro.value = 'Erro ao cancelar movimentação.'
    }
  } catch (e: any) {

    // Tratar erro de estoque negativo
    if (e.response?.data?.erro === 'Cancelamento deixaria estoque negativo') {
      const detalhes = e.response.data.detalhes[0]
      erro.value = `Não é possível cancelar: estoque ficaria negativo (${detalhes.produto_nome} em ${detalhes.apartamento_nome}: ${detalhes.estoque_atual} → ${detalhes.estoque_apos_cancelamento})`
    } else {
      erro.value = e.response?.data || e.response?.data?.mensagem || 'Erro ao cancelar movimentação.'
    }
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title class="text-error">Cancelar Movimentação</v-card-title>
      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-alert type="warning" class="mb-4">
          <strong>Atenção:</strong> O cancelamento é irreversível e pode cancelar movimentações derivadas em cascata.
        </v-alert>

        <div v-if="movimentacao" class="mb-4">
          <p><strong>Produto:</strong> {{ movimentacao.produto_nome }}</p>
          <p><strong>Tipo:</strong>
            <v-chip :color="movimentacao.tipo_movimentacao === 'entrada' ? 'success' : movimentacao.tipo_movimentacao === 'saida' ? 'error' : 'info'" size="small">
              {{ movimentacao.tipo_movimentacao }}
            </v-chip>
          </p>
          <p><strong>Quantidade:</strong> {{ movimentacao.quantidade }}</p>
          <p><strong>Apartamento:</strong> {{ movimentacao.apartamento_nome }}</p>
          <p><strong>Data:</strong> {{ new Date(movimentacao.data_hora).toLocaleString('pt-BR') }}</p>
        </div>

        <v-textarea
          label="Motivo do Cancelamento (obrigatório)"
          v-model="motivo_cancelamento"
          rows="4"
          required
          placeholder="Ex: Lançamento incorreto, produto errado, apartamento errado, etc."
          hint="Este motivo ficará registrado para auditoria"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Voltar</v-btn>
        <v-btn color="error" variant="flat" :loading="carregando" @click="cancelarMovimentacao">
          Confirmar Cancelamento
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
