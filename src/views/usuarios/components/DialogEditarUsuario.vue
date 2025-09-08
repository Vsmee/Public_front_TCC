<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  usuario: { id: number, nome: string, email: string } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const email = ref('')
const senha = ref('') // Senha nova, opcional

// Controle
const carregando = ref(false)
const erro = ref('')

// Quando o usuário for passado, preencher os campos
watch(() => props.usuario, (novoUsuario) => {
  if (novoUsuario) {
    nome.value = novoUsuario.nome
    email.value = novoUsuario.email
    senha.value = ''
  }
})

// Função para atualizar o usuário
const atualizarUsuario = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      nome: nome.value,
      email: email.value
    }

    if (senha.value) {
      payload.senha = senha.value
    }

    console.log('Payload enviado:', payload)

    await axios.put(`http://localhost:3000/api/usuarios/${props.usuario?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    console.error('Erro ao atualizar usuário:', e)
    erro.value = 'Erro ao atualizar usuário.'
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
      <v-card-title>Editar Usuário</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Email" v-model="email" required />
        <v-text-field label="Nova Senha (opcional)" v-model="senha" type="password" />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarUsuario">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
