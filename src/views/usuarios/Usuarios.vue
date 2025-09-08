<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import DialogCriarUsuario from './components/DialogCriarUsuario.vue'
import DialogEditarUsuario from './components/DialogEditarUsuario.vue'
import DialogExcluirUsuario from './components/DialogExcluirUsuario.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'




// Estados básicos
const usuarios = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')


// Carregar dados
onMounted(async () => {
  await buscarUsuarios()
  try {
    const response = await axios.get('http://localhost:3000/api/usuarios', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    usuarios.value = response.data
  } catch (e) {
    erro.value = 'Erro ao carregar usuários.'
  } finally {
    carregando.value = false
  }
})

// Cabeçalhos da tabela
const headers = [
  { title: '#', value: 'id', sortable: true }, // geralmente não queremos ordenar pelo ID visualmente
  { title: 'Nome', value: 'nome', sortable: true },
  { title: 'Email', value: 'email', sortable: true },
  { title: 'Criado em', value: 'criado_em', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false }
]



// Funcoes e Acoes

// Buscar Usuarios
const buscarUsuarios = async () => {
  carregando.value = true
  erro.value = ''

  try {
    const response = await axios.get('http://localhost:3000/api/usuarios', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    usuarios.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar usuários.'
  } finally {
    carregando.value = false
  }
}


//Criar Usuarios
const dialogCriar = ref(false)

const abrirDialogCriar = () => {
  dialogCriar.value = true
}

const fecharDialogCriar = () => {
  dialogCriar.value = false
}

const usuarioCriado = async () => {
  console.log('Usuário criado, atualizando lista...')
  await buscarUsuarios()
  mensagemToast.value = 'Usuário criado com sucesso!'
}



// Editar Usuarios
const dialogEditar = ref(false)
const usuarioSelecionado = ref<{ id: number, nome: string, email: string } | null>(null)

const abrirDialogEditar = (usuario: any) => {
  usuarioSelecionado.value = usuario
  dialogEditar.value = true
}

const fecharDialogEditar = () => {
  dialogEditar.value = false
  usuarioSelecionado.value = null
}

const usuarioAtualizado = async () => {
  console.log('Usuário atualizado, recarregando lista...')
  await buscarUsuarios()
  mensagemToast.value = 'Usuário atualizado com sucesso!'
}


// Deletar Usuario

const dialogExcluir = ref(false)

const abrirDialogExcluir = (usuario: any) => {
  usuarioSelecionado.value = usuario
  dialogExcluir.value = true
}

const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  usuarioSelecionado.value = null
}

const usuarioExcluido = async () => {
  console.log('Usuário excluído, recarregando lista...')
  await buscarUsuarios()
  mensagemToast.value = 'Usuário excluído com sucesso!'
}



</script>

<template>
  <div class="pa-6">
    <!-- Alertas -->
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <!-- Data Table -->
    <v-data-table
    :headers="headers"
    :items="usuarios"
    :search="busca"
    class="elevation-1 rounded"
    item-value="id"
    >


    <!-- HEADER -->

    <template #top>
    <v-toolbar flat class="px-2">
      <v-toolbar-title class="d-flex align-center">
        <v-icon color="primary" icon="mdi-account-multiple" size="small" start></v-icon>
        Usuários Cadastrados
      </v-toolbar-title>

      <v-spacer />

      <v-text-field
        v-model="busca"
        label="Buscar usuário"
        prepend-inner-icon="mdi-magnify"
        density="compact"
        variant="outlined"
        hide-details
        class="mr-4"
        style="max-width: 300px;"
      />

      <v-btn
        color="primary"

        rounded="lg"
        variant="flat"
        
        @click="abrirDialogCriar"
      >
      <PlusIcon size="20" /> Novo Usuário
      </v-btn>
    </v-toolbar>
  </template>

  <template #item.criado_em="{ item }">
  <div>
    {{ formatarData(item.criado_em) }}
  </div>
  </template>

    <!-- Ações -->
    <template #item.acoes="{ item }">

      <v-btn variant="text" size="small" color="warning" @click="abrirDialogEditar(item)">
        <PencilIcon size="20" />
      </v-btn>

      <v-btn variant="text" size="small" color="error" @click="abrirDialogExcluir(item)">
        <TrashIcon size="20" />
      </v-btn>

    </template>
    </v-data-table>

    <!-- Dialog -->
    <DialogCriarUsuario
      :open="dialogCriar"
      :onClose="fecharDialogCriar"
      :onCreated="usuarioCriado"
    />

    <DialogEditarUsuario
      :open="dialogEditar"
      :usuario="usuarioSelecionado"
      :onClose="fecharDialogEditar"
      :onUpdated="usuarioAtualizado"
    />

    <DialogExcluirUsuario
      :open="dialogExcluir"
      :usuario="usuarioSelecionado"
      :onClose="fecharDialogExcluir"
      :onDeleted="usuarioExcluido"
    />

    <!-- Toast -->
    <BaseToast :mensagem="mensagemToast" />

  </div>
</template>
