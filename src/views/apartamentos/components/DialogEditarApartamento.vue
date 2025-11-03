<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  apartamento: { id: number, nome: string, codigo: string, andar_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const andar_id = ref<number | null>(null)

// Lista para dropdown
const andares = ref<{id: number, numero: string, nome_predio: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoAndares = ref(false)
const erro = ref('')

// Função para buscar andares
const buscarAndares = async () => {
  carregandoAndares.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/andares', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    andares.value = response.data
  } catch (e: any) {
  } finally {
    carregandoAndares.value = false
  }
}

// Carrega andares quando o componente é montado
onMounted(() => {
  buscarAndares()
})

// Preencher os campos quando o apartamento for passado
watch(() => props.apartamento, (novoApartamento) => {
  if (novoApartamento) {
    nome.value = novoApartamento.nome
    codigo.value = novoApartamento.codigo
    andar_id.value = novoApartamento.andar_id
  }
})

// Função para atualizar apartamento
const atualizarApartamento = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      andar_id: andar_id.value
    }

    await axios.put(`http://localhost:3000/api/apartamentos/${props.apartamento?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    erro.value = 'Erro ao atualizar apartamento.'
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
      <v-card-title>Editar Apartamento</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-select
          label="Andar"
          v-model="andar_id"
          :items="andares"
          :item-title="(item) => `Andar ${item.numero} - ${item.nome_predio}`"
          item-value="id"
          :loading="carregandoAndares"
          required
          hint="Selecione o andar onde o apartamento está localizado"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarApartamento">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
