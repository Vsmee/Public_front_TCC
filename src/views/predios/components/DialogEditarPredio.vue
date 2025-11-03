<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  predio: { id: number, nome: string, codigo: string, deposito_id: number, rua_id?: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)
const rua_id = ref<number | null>(null)

// Listas para dropdowns
const depositos = ref<{id: number, nome: string}[]>([])
const ruas = ref<{id: number, nome: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDepositos = ref(false)
const carregandoRuas = ref(false)
const erro = ref('')

// Função para buscar depósitos
const buscarDepositos = async () => {
  carregandoDepositos.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/depositos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    depositos.value = response.data
  } catch (e: any) {
  } finally {
    carregandoDepositos.value = false
  }
}

// Função para buscar ruas
const buscarRuas = async () => {
  if (!deposito_id.value) {
    ruas.value = []
    return
  }

  carregandoRuas.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${deposito_id.value}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    ruas.value = response.data
  } catch (e: any) {
    ruas.value = []
  } finally {
    carregandoRuas.value = false
  }
}

// Carrega depósitos quando o componente é montado
onMounted(() => {
  buscarDepositos()
})

// Preencher os campos quando o prédio for passado
watch(() => props.predio, async (novoPredio) => {
  if (novoPredio) {
    nome.value = novoPredio.nome
    codigo.value = novoPredio.codigo
    deposito_id.value = novoPredio.deposito_id
    rua_id.value = novoPredio.rua_id || null

    // Busca as ruas do depósito
    await buscarRuas()
  }
})

// Monitora mudanças no depósito selecionado
watch(deposito_id, (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior && novoDepositoId) {
    rua_id.value = null // Limpa rua selecionada
    buscarRuas()
  }
})

// Atualizar prédio
const atualizarPredio = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      nome: nome.value,
      codigo: codigo.value,
      deposito_id: deposito_id.value
    }

    // Adiciona rua_id (pode ser null para remover da rua)
    payload.rua_id = rua_id.value

    await axios.put(`http://localhost:3000/api/predios/${props.predio?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    erro.value = 'Erro ao atualizar prédio.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog
    :model-value="open"
    @update:model-value="onClose"
    max-width="500"
  >
    <v-card>
      <v-card-title>Editar Prédio</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-select
          label="Depósito"
          v-model="deposito_id"
          :items="depositos"
          item-title="nome"
          item-value="id"
          :loading="carregandoDepositos"
          required
          hint="Selecione o depósito onde o prédio está localizado"
          persistent-hint
        />
        <v-select
          label="Rua (opcional)"
          v-model="rua_id"
          :items="ruas"
          item-title="nome"
          item-value="id"
          :loading="carregandoRuas"
          clearable
          :disabled="!deposito_id"
          hint="Deixe em branco para remover o prédio da rua"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarPredio">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
