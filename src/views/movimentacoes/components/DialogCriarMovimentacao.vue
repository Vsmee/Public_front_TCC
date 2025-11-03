<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados da nova movimentação
const produto_id = ref<number | null>(null)
const apartamento_id = ref<number | null>(null)
const tipo_movimentacao = ref('entrada')
const quantidade = ref('')
const lote = ref('')
const data_validade = ref('')
const observacao = ref('')

// Listas para dropdowns
const produtos = ref<{id: number, nome: string, codigo: string}[]>([])
const apartamentos = ref<{id: number, nome: string, nome_andar: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDados = ref(false)
const erro = ref('')

const tiposMovimentacao = [
  { value: 'entrada', title: 'Entrada' },
  { value: 'saida', title: 'Saída' },
  { value: 'ajuste', title: 'Ajuste' }
]

// Buscar produtos e apartamentos
const buscarDados = async () => {
  carregandoDados.value = true
  try {
    const [produtosRes, apartamentosRes] = await Promise.all([
      axios.get('http://localhost:3000/api/produtos', {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      }),
      axios.get('http://localhost:3000/api/apartamentos', {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      })
    ])
    produtos.value = produtosRes.data
    apartamentos.value = apartamentosRes.data
  } catch (e: any) {
  } finally {
    carregandoDados.value = false
  }
}

const criarMovimentacao = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      produto_id: produto_id.value,
      apartamento_id: apartamento_id.value,
      tipo_movimentacao: tipo_movimentacao.value,
      quantidade: parseInt(quantidade.value)
    }

    if (lote.value) payload.lote = lote.value
    if (data_validade.value) payload.data_validade = data_validade.value
    if (observacao.value) payload.observacao = observacao.value

    const response = await axios.post('http://localhost:3000/api/movimentacoes', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      limparFormulario()
      props.onClose()
    } else {
      erro.value = 'Erro ao criar movimentação.'
    }
  } catch (e: any) {
    erro.value = e.response?.data || 'Erro ao criar movimentação.'
  } finally {
    carregando.value = false
  }
}

const limparFormulario = () => {
  produto_id.value = null
  apartamento_id.value = null
  tipo_movimentacao.value = 'entrada'
  quantidade.value = ''
  lote.value = ''
  data_validade.value = ''
  observacao.value = ''
}

onMounted(() => {
  buscarDados()
})
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title>Nova Movimentação</v-card-title>
      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-select
          label="Produto"
          v-model="produto_id"
          :items="produtos"
          :item-title="(item) => `${item.nome} (${item.codigo || 'sem código'})`"
          item-value="id"
          :loading="carregandoDados"
          required
          class="mb-2"
        />

        <v-select
          label="Apartamento"
          v-model="apartamento_id"
          :items="apartamentos"
          :item-title="(item) => `${item.nome} - ${item.nome_andar}`"
          item-value="id"
          :loading="carregandoDados"
          required
          class="mb-2"
        />

        <v-select
          label="Tipo de Movimentação"
          v-model="tipo_movimentacao"
          :items="tiposMovimentacao"
          required
          class="mb-2"
        />

        <v-text-field
          label="Quantidade"
          v-model="quantidade"
          type="number"
          required
          class="mb-2"
          hint="Para saída, informe valor positivo (será convertido automaticamente)"
          persistent-hint
        />

        <v-text-field
          label="Lote (opcional)"
          v-model="lote"
          class="mb-2"
        />

        <v-text-field
          label="Data de Validade (opcional)"
          v-model="data_validade"
          type="date"
          class="mb-2"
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
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarMovimentacao">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
