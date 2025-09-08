<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import DialogCriarPredio from './components/DialogCriarPredio.vue'
import DialogEditarPredio from './components/DialogEditarPredio.vue'
import DialogExcluirPredio from './components/DialogExcluirPredio.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

// Estados principais
const predios = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

// Buscar prédios
const buscarPredios = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const response = await axios.get('http://localhost:3000/api/predios', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    predios.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar prédios.'
  } finally {
    carregando.value = false
  }
}

onMounted(buscarPredios)

// Cabeçalhos da tabela
const headers = [
  { title: '#', value: 'id', sortable: true },
  { title: 'Código', value: 'codigo', sortable: true },
  { title: 'Nome', value: 'nome', sortable: true },
  { title: 'Criado em', value: 'criado_em', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false }
]

// Criar
const dialogCriar = ref(false)
const abrirDialogCriar = () => (dialogCriar.value = true)
const fecharDialogCriar = () => (dialogCriar.value = false)
const predioCriado = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio criado com sucesso!'
}

// Editar
const dialogEditar = ref(false)
const predioSelecionado = ref<any>(null)
const abrirDialogEditar = (item: any) => {
  predioSelecionado.value = item
  dialogEditar.value = true
}
const fecharDialogEditar = () => {
  dialogEditar.value = false
  predioSelecionado.value = null
}
const predioAtualizado = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio atualizado com sucesso!'
}

// Excluir
const dialogExcluir = ref(false)
const abrirDialogExcluir = (item: any) => {
  predioSelecionado.value = item
  dialogExcluir.value = true
}
const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  predioSelecionado.value = null
}
const predioExcluido = async () => {
  await buscarPredios()
  mensagemToast.value = 'Prédio excluído com sucesso!'
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="predios"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <!-- Topo -->
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            <v-icon color="primary" icon="mdi-office-building" size="small" start />
            Prédios Cadastrados
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar prédio"
            prepend-inner-icon="mdi-magnify"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px;"
          />

          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Novo Prédio
          </v-btn>
        </v-toolbar>
      </template>

      <!-- Formatar data -->
      <template #item.criado_em="{ item }">
        <div>{{ formatarData(item.criado_em) }}</div>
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

    <!-- Dialogs -->
    <DialogCriarPredio :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="predioCriado" />
    <DialogEditarPredio
      :open="dialogEditar"
      :predio="predioSelecionado"
      :onClose="fecharDialogEditar"
      :onUpdated="predioAtualizado"
    />
    <DialogExcluirPredio
      :open="dialogExcluir"
      :predio="predioSelecionado"
      :onClose="fecharDialogExcluir"
      :onDeleted="predioExcluido"
    />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
