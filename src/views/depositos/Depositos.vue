<script setup lang="ts">
import { ref, onMounted } from 'vue'
import CardDeposito from './components/CardDeposito.vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import DialogEditarDeposito from './components/DialogEditarDeposito.vue'
import DialogExcluirDeposito from './components/DialogExcluirDeposito.vue'
import DialogImportarDeposito from './components/DialogImportarDeposito.vue'
import DialogCriarDeposito from './components/DialogCriarDeposito.vue'
import BaseToast from '@/components/BaseToast.vue'
import { computed } from 'vue'

// Estados básicos
const depositos = ref([])
const carregando = ref(true)
const erro = ref('')
const router = useRouter()
const navegarParaVisualizacao = (id: number) => router.push(`/depositos/${id}`)
const mensagemToast = ref('')
const busca = ref('')


const depositosFiltrados = computed(() => {
  if (!busca.value) return depositos.value

  const termo = busca.value.toLowerCase()
  return depositos.value.filter(d => d.nome.toLowerCase().includes(termo))
})

// Carregar dados
onMounted(async () => {
  await buscarDepositos()
})

const buscarDepositos = async () => {
  carregando.value = true
  erro.value = ''

  try {
    const response = await axios.get('http://localhost:3000/api/depositos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    depositos.value = response.data
  } catch (e) {
    erro.value = 'Erro ao carregar depósitos.'
  } finally {
    carregando.value = false
  }
}

// Dialog Editar Deposito
const dialogEditar = ref(false)
const depositoSelecionado = ref<{ id: number; nome: string } | null>(null)

const abrirDialogEditar = (id: number) => {
  const deposito = depositos.value.find(d => d.id === id)
  depositoSelecionado.value = deposito || null
  dialogEditar.value = true
}

const fecharDialogEditar = () => {
  dialogEditar.value = false
  depositoSelecionado.value = null
}

const depositoAtualizado = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito atualizado com sucesso!'
}

// Dialog Excluir Deposito
const dialogExcluir = ref(false)

const abrirDialogExcluir = (id: number) => {
  const deposito = depositos.value.find(d => d.id === id)
  depositoSelecionado.value = deposito || null
  dialogExcluir.value = true
}

const fecharDialogExcluir = () => {
  dialogExcluir.value = false
  depositoSelecionado.value = null
}

const depositoExcluido = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito excluído com sucesso!'
}

// Dialog Importar Deposito
const dialogImportar = ref(false)
const depositoImportar = ref<{ id: number; nome: string } | null>(null)

const abrirDialogImportar = (id: number) => {
  const deposito = depositos.value.find(d => d.id === id)
  depositoImportar.value = deposito || null
  dialogImportar.value = true
}

const fecharDialogImportar = () => {
  dialogImportar.value = false
  depositoImportar.value = null
}

const depositoImportado = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Importação concluída com sucesso!'
}

// Dialog Criar Deposito
const dialogCriar = ref(false)

const abrirDialogCriar = () => {
  dialogCriar.value = true
}

const fecharDialogCriar = () => {
  dialogCriar.value = false
}

const depositoCriado = async () => {
  await buscarDepositos()
  mensagemToast.value = 'Depósito criado com sucesso!'
}


</script>

<template>
  <div class="pa-6">

    <v-card class="pa-4 mb-6 " >

    <v-card-title class="px-4 py-3">
    <v-row class="w-100" align="center" justify="space-between" no-gutters>
        <!-- Lado esquerdo -->
        <v-col cols="12" md="6">
        <div>
            <h2 class="text-subtitle-1 font-weight-medium mb-1">Meus Depósitos</h2>
            <p class="text-body-2 text-medium-emphasis mb-0">Gerencie seus depósitos cadastrados</p>
        </div>
        </v-col>

        <!-- Lado direito -->
        <v-col cols="12" md="6" class="d-flex justify-end align-center" style="gap: 24px;">
        <v-text-field
            v-model="busca"
            label="Buscar depósito"
            hide-details
            density="compact"
            variant="outlined"
            prepend-inner-icon="mdi-magnify"
            style="max-width: 300px;"
        />

        <v-btn color="primary" rounded="lg" variant="flat" @click="abrirDialogCriar">
            <PlusIcon size="20" class="mr-1" />
            Novo Depósito
        </v-btn>
        </v-col>
    </v-row>
    </v-card-title>



    <!-- 🔹 LINHA SEPARADORA -->
    <v-divider class="my-2 opacity-75" />


  <!-- Conteúdo (os cards de depósitos) -->
    <v-card-text class="px-0 pt-4">
        <v-row dense>
        <v-col
            cols="12"
            sm="6"
            md="4"
            v-for="deposito in depositosFiltrados"
            :key="deposito.id"
        >
            <CardDeposito
            :id="deposito.id"
            :nome="deposito.nome"
            :criadoEm="deposito.criado_em"
            @editar="abrirDialogEditar"
            @excluir="abrirDialogExcluir"
            @importar="abrirDialogImportar"
            @visualizar="navegarParaVisualizacao"
            
            />
        </v-col>
        </v-row>
    </v-card-text>
    </v-card>

    <DialogEditarDeposito
    :open="dialogEditar"
    :deposito="depositoSelecionado"
    :onClose="fecharDialogEditar"
    :onUpdated="depositoAtualizado"
    />

    <DialogExcluirDeposito
    :open="dialogExcluir"
    :deposito="depositoSelecionado"
    :onClose="fecharDialogExcluir"
    :onDeleted="depositoExcluido"
    />

    <DialogImportarDeposito
    :open="dialogImportar"
    :deposito="depositoImportar"
    :onClose="fecharDialogImportar"
    :onImported="depositoImportado"
    />

    <DialogCriarDeposito
    :open="dialogCriar"
    :onClose="fecharDialogCriar"
    :onCreated="depositoCriado"
    />


    <!-- Toast -->
    <BaseToast :mensagem="mensagemToast" />

    <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular indeterminate v-if="carregando" />

  </div>
</template>
