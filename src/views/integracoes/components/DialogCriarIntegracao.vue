<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  criado: []
}>()

const endpoint = ref('')
const status = ref('ativo')
const salvando = ref(false)
const erro = ref('')

const form = ref<any>(null)

const regras = {
  endpoint: [
    (v: string) => !!v || 'Endpoint é obrigatório',
    (v: string) => {
      try {
        new URL(v)
        return true
      } catch {
        return 'Endpoint deve ser uma URL válida (ex: https://wms-externo.com)'
      }
    }
  ]
}

watch(() => props.modelValue, (value) => {
  if (value) {
    limparFormulario()
  }
})

const limparFormulario = () => {
  endpoint.value = ''
  status.value = 'ativo'
  erro.value = ''
  form.value?.resetValidation()
}

const salvar = async () => {
  const { valid } = await form.value.validate()
  if (!valid) return

  salvando.value = true
  erro.value = ''

  try {
    await axios.post(
      'http://localhost:3000/api/integracoes',
      {
        endpoint: endpoint.value,
        status: status.value,
        token: '' // Campo legado, enviando vazio
      },
      {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      }
    )

    emit('criado')
    fechar()
  } catch (e: any) {
    erro.value = e.response?.data?.message || 'Erro ao criar integração'
  } finally {
    salvando.value = false
  }
}

const fechar = () => {
  emit('update:modelValue', false)
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="600" persistent>
    <v-card>
      <v-card-title class="d-flex align-center pa-4 bg-primary">
        <v-icon class="mr-2">mdi-plus-circle</v-icon>
        <span>Nova Integração WMS</span>
      </v-card-title>

      <v-card-text class="pa-4">
        <v-form ref="form" @submit.prevent="salvar">
          <v-text-field
            v-model="endpoint"
            label="Endpoint *"
            placeholder="https://wms-externo.com"
            variant="outlined"
            prepend-inner-icon="mdi-link-variant"
            :rules="regras.endpoint"
            :disabled="salvando"
            hint="URL completa do sistema WMS externo"
            persistent-hint
            class="mb-4"
          />

          <v-select
            v-model="status"
            label="Status"
            :items="[
              { title: 'Ativo', value: 'ativo' },
              { title: 'Inativo', value: 'inativo' }
            ]"
            variant="outlined"
            prepend-inner-icon="mdi-toggle-switch"
            :disabled="salvando"
          />

          <v-alert v-if="erro" type="error" class="mt-4">
            {{ erro }}
          </v-alert>
        </v-form>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="fechar"
          :disabled="salvando"
        >
          Cancelar
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          @click="salvar"
          :loading="salvando"
        >
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
