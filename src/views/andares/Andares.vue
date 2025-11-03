<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import DialogCriarAndar from './components/DialogCriarAndar.vue'
import DialogEditarAndar from './components/DialogEditarAndar.vue'
import DialogExcluirAndar from './components/DialogExcluirAndar.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

// Router
const router = useRouter()

// Estados principais
const andares = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')

// Cabeçalhos da tabela
const headers = [
  { title: '#', value: 'id' },
  { title: 'Número do Andar', value: 'numero' },
  { title: 'Prédio', value: 'nome_predio'},
  { title: 'Ações', value: 'acoes', sortable: false, align: 'center', width: '300px' }
]


// Função para buscar andares
const buscarAndares = async () => {
  carregando.value = true
  erro.value = ''

  try {
    const response = await axios.get('http://localhost:3000/api/andares', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    andares.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar andares.'
  } finally {
    carregando.value = false
  }
}

onMounted(buscarAndares)

// Criar Andar
const dialogCriar = ref(false)

const abrirDialogCriar = () => dialogCriar.value = true
const fecharDialogCriar = () => dialogCriar.value = false

const andarCriado = async () => {
  await buscarAndares()
  mensagemToast.value = 'Andar criado com sucesso!'
}

// Editar Andar
const dialogEditar = ref(false)
const andarSelecionado = ref(null)

const abrirDialogEditar = (andar: any) => {
  andarSelecionado.value = andar
  dialogEditar.value = true
}

const fecharDialogEditar = () => {
  dialogEditar.value = false
  andarSelecionado.value = null
}

const andarAtualizado = async () => {
  await buscarAndares()
  mensagemToast.value = 'Andar atualizado com sucesso!'
}

// Excluir Andar
const dialogExcluir = ref(false)

const abrirDialogExcluir = (andar: any) => {
  andarSelecionado.value = andar
  dialogExcluir.value = true
}

const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  andarSelecionado.value = null
}

const andarExcluido = async () => {
  await buscarAndares()
  mensagemToast.value = 'Andar excluído com sucesso!'
}

// Visualizar
const visualizarAndar = async (andar: any) => {
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    // Buscar dados completos do andar para obter predio_id
    const responseAndar = await axios.get(`http://localhost:3000/api/andares/${andar.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const andarCompleto = responseAndar.data
    const predioId = andarCompleto.predio_id

    if (!predioId) {
      mensagemToast.value = 'Erro: Prédio não encontrado para este andar'
      return
    }

    // Buscar prédio para obter rua_id
    const responsePredio = await axios.get(`http://localhost:3000/api/predios/${predioId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const predio = responsePredio.data

    // Buscar rua para obter deposito_id
    const responseRua = await axios.get(`http://localhost:3000/api/ruas/${predio.rua_id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const rua = responseRua.data
    const depositoId = rua.deposito_id

    if (!depositoId) {
      mensagemToast.value = 'Erro: Depósito não encontrado para este andar'
      return
    }

    // Navegar para visualização do prédio
    router.push({
      name: 'VisualizacaoPredio',
      params: {
        depositoId: depositoId.toString(),
        predioId: predioId.toString()
      }
    })
  } catch (e) {
    mensagemToast.value = 'Erro ao buscar detalhes do andar'
  }
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="andares"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            <!-- <v-icon color="primary" icon="mdi-floor-plan" start /> -->
            Andares Cadastrados
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar andar"
            
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px;"
          />

          <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" /> Novo Andar
          </v-btn>
        </v-toolbar>
      </template>

      <template #item.criado_em="{ item }">
        <div>{{ formatarData(item.criado_em) }}</div>
      </template>

      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="info" @click="visualizarAndar(item)" title="Visualizar Andar">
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

    <!-- Dialogs -->
    <DialogCriarAndar :open="dialogCriar" :onClose="fecharDialogCriar" :onCreated="andarCriado" />
    <DialogEditarAndar :open="dialogEditar" :andar="andarSelecionado" :onClose="fecharDialogEditar" :onUpdated="andarAtualizado" />
    <DialogExcluirAndar :open="dialogExcluir" :andar="andarSelecionado" :onClose="fecharDialogExcluir" :onDeleted="andarExcluido" />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
