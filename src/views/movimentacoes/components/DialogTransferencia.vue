<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados da transferência
const produto_id = ref<number | null>(null)
const apartamento_origem_id = ref<number | null>(null)
const apartamento_destino_id = ref<number | null>(null)
const quantidade = ref('')
const observacao = ref('')

// Listas para dropdowns
const produtos = ref<{id: number, nome: string, codigo: string}[]>([])
const apartamentos = ref<{id: number, nome: string, nome_andar: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDados = ref(false)
const erro = ref('')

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

const realizarTransferencia = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      produto_id: produto_id.value,
      apartamento_origem_id: apartamento_origem_id.value,
      apartamento_destino_id: apartamento_destino_id.value,
      quantidade: parseInt(quantidade.value),
      observacao: observacao.value || ''
    }

    const response = await axios.post('http://localhost:3000/api/movimentacoes/transferir', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      limparFormulario()
      props.onClose()
    } else {
      erro.value = 'Erro ao realizar transferência.'
    }
  } catch (e: any) {
    erro.value = e.response?.data || 'Erro ao realizar transferência.'
  } finally {
    carregando.value = false
  }
}

const limparFormulario = () => {
  produto_id.value = null
  apartamento_origem_id.value = null
  apartamento_destino_id.value = null
  quantidade.value = ''
  observacao.value = ''
}

onMounted(() => {
  buscarDados()
})
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title>Transferir Produto</v-card-title>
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
          label="Apartamento de Origem"
          v-model="apartamento_origem_id"
          :items="apartamentos"
          :item-title="(item) => `${item.nome} - ${item.nome_andar}`"
          item-value="id"
          :loading="carregandoDados"
          required
          class="mb-2"
        />

        <v-select
          label="Apartamento de Destino"
          v-model="apartamento_destino_id"
          :items="apartamentos"
          :item-title="(item) => `${item.nome} - ${item.nome_andar}`"
          item-value="id"
          :loading="carregandoDados"
          required
          class="mb-2"
        />

        <v-text-field
          label="Quantidade"
          v-model="quantidade"
          type="number"
          required
          class="mb-2"
          hint="Quantidade a ser transferida"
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
        <v-btn color="primary" variant="flat" :loading="carregando" @click="realizarTransferencia">
          Transferir
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
