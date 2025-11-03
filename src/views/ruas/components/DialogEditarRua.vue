<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  rua: { id: number, nome: string, codigo: string, deposito_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)

// Lista para dropdown
const depositos = ref<{id: number, nome: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDepositos = ref(false)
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

// Carrega depósitos quando o componente é montado
onMounted(() => {
  buscarDepositos()
})

// Quando a rua for passada, preencher os campos
watch(() => props.rua, (novaRua) => {
  if (novaRua) {
    nome.value = novaRua.nome
    codigo.value = novaRua.codigo
    deposito_id.value = novaRua.deposito_id
  }
})

// Função para atualizar a rua
const atualizarRua = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      deposito_id: deposito_id.value
    }

    await axios.put(`http://localhost:3000/api/ruas/${props.rua?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    erro.value = 'Erro ao atualizar rua.'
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
      <v-card-title>Editar Rua</v-card-title>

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
          hint="Selecione o depósito onde a rua está localizada"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarRua">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
