<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados do novo usuário
const nome = ref('')
const email = ref('')
const senha = ref('')

// Controle de loading e erro
const carregando = ref(false)
const erro = ref('')

// Função para criar o usuário
const criarUsuario = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const response = await axios.post('http://localhost:3000/api/usuarios', {
      nome: nome.value,
      email: email.value,
      senha: senha.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    // ✅ Verifica o status de resposta
    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao criar usuário.'
    }

  } catch (e: any) {
    console.error('Erro ao criar usuário:', e)
    erro.value = 'Erro ao criar usuário.'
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
      <v-card-title>Criar Novo Usuário</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required></v-text-field>
        <v-text-field label="Email" v-model="email" required></v-text-field>
        <v-text-field label="Senha" v-model="senha" required type="password"></v-text-field>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarUsuario">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
