<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import DialogCriarRua from './components/DialogCriarRua.vue'
import DialogEditarRua from './components/DialogEditarRua.vue'
import DialogExcluirRua from './components/DialogExcluirRua.vue'
import BaseToast from '@/components/BaseToast.vue'

// Router
const router = useRouter()


// Estados principais
const ruas = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

// Cabeçalhos
const headers = [
  { title: '#', value: 'id', sortable: true },
  { title: 'Código', value: 'codigo', sortable: true },
  { title: 'Nome', value: 'nome', sortable: true },
  { title: 'Deposito', value: 'nome_deposito', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false, align: 'middle', width: '300px' }
]

// Buscar dados
const buscarRuas = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const response = await axios.get('http://localhost:3000/api/ruas', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    ruas.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar ruas.'
  } finally {
    carregando.value = false
  }
}

onMounted(buscarRuas)

// Criar
const dialogCriar = ref(false)
const abrirDialogCriar = () => dialogCriar.value = true
const fecharDialogCriar = () => dialogCriar.value = false
const ruaCriada = async () => {
  await buscarRuas()
  mensagemToast.value = 'Rua criada com sucesso!'
}

// Editar
const dialogEditar = ref(false)
const ruaSelecionada = ref(null)
const abrirDialogEditar = (rua: any) => {
  ruaSelecionada.value = rua
  dialogEditar.value = true
}
const fecharDialogEditar = () => {
  dialogEditar.value = false
  ruaSelecionada.value = null
}
const ruaAtualizada = async () => {
  await buscarRuas()
  mensagemToast.value = 'Rua atualizada com sucesso!'
}

// Excluir
const dialogExcluir = ref(false)
const abrirDialogExcluir = (rua: any) => {
  ruaSelecionada.value = rua
  dialogExcluir.value = true
}
const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  ruaSelecionada.value = null
}
const ruaExcluida = async () => {
  await buscarRuas()
  mensagemToast.value = 'Rua excluída com sucesso!'
}

// Visualizar
const visualizarRua = (rua: any) => {
  router.push({
    name: 'VisualizacaoRua',
    params: {
      depositoId: rua.deposito_id,
      ruaId: rua.id
    }
  })
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="ruas"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            <v-icon color="primary" icon="mdi-road-variant" size="small" start />
            Ruas Cadastradas
          </v-toolbar-title>
          <v-spacer />
          <v-text-field
            v-model="busca"
            label="Buscar rua"
            prepend-inner-icon="mdi-magnify"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px"
          />
          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Nova Rua
          </v-btn>
        </v-toolbar>
      </template>

      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="info" @click="visualizarRua(item)" title="Visualizar Rua">
          <EyeIcon size="20" />
        </v-btn>
        <v-btn variant="text" size="small" color="warning" @click="abrirDialogEditar(item)">
          <PencilIcon size="20" />
        </v-btn>
        <v-btn variant="text" size="small" color="error" @click="abrirDialogExcluir(item)">
          <TrashIcon size="20" />
        </v-btn>
      </template>
    </v-data-table>

    <DialogCriarRua :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="ruaCriada" />
    <DialogEditarRua :open="dialogEditar" :rua="ruaSelecionada" :onClose="fecharDialogEditar" :onUpdated="ruaAtualizada" />
    <DialogExcluirRua :open="dialogExcluir" :rua="ruaSelecionada" :onClose="fecharDialogExcluir" :onDeleted="ruaExcluida" />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
