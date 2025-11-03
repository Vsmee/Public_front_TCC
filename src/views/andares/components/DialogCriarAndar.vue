<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Formulário
const numero = ref('')
const predio_id = ref<number | null>(null)

// Lista para dropdown
const predios = ref<{id: number, nome: string}[]>([])

// Estados
const carregando = ref(false)
const carregandoPredios = ref(false)
const erro = ref('')

// Função para buscar prédios
const buscarPredios = async () => {
  carregandoPredios.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/predios', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    predios.value = response.data
  } catch (e: any) {
  } finally {
    carregandoPredios.value = false
  }
}

// Criar andar
const criarAndar = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const response = await axios.post('http://localhost:3000/api/andares', {
      numero: numero.value,
      predio_id: predio_id.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao criar andar.'
    }
  } catch (e) {
    erro.value = 'Erro ao criar andar.'
  } finally {
    carregando.value = false
  }
}

// Carrega prédios quando o componente é montado
onMounted(() => {
  buscarPredios()
})
</script>

<template>
  <v-dialog
    :model-value="open"
    @update:model-value="onClose"
    max-width="500"
  >
    <v-card>
      <v-card-title>Criar Novo Andar</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Número do Andar" v-model="numero" required />
        <v-select
          label="Prédio"
          v-model="predio_id"
          :items="predios"
          item-title="nome"
          item-value="id"
          :loading="carregandoPredios"
          required
          hint="Selecione o prédio onde o andar será criado"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarAndar">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
