<script setup lang="ts">
import { ref } from 'vue';
import axios from 'axios';
import { useRouter } from 'vue-router';

const router = useRouter();

const checkbox = ref(false);
const show1 = ref(false);
const senha = ref('');
const email = ref('');
const firstname = ref('');
const lastname = ref('');
const erro = ref('');
const sucesso = ref(false);

const passwordRules = ref([
  (v: string) => !!v || 'Senha é obrigatória',
  (v: string) => (v && v.length <= 20) || 'Máximo de 20 caracteres'
]);

const emailRules = ref([
  (v: string) => !!v || 'Email é obrigatório',
  (v: string) => /.+@.+\..+/.test(v) || 'Email inválido'
]);

const cadastrar = async () => {
  erro.value = '';
  sucesso.value = false;
  const nome = `${firstname.value} ${lastname.value}`.trim();

  try {
    await axios.post('http://localhost:3000/api/usuarios', {
      nome,
      email: email.value,
      senha: senha.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    });


    sucesso.value = true;
    setTimeout(() => {
      router.push('/');
    }, 1500);
  } catch (e) {
    erro.value = 'Erro ao cadastrar. Verifique os dados ou tente novamente.';
  }
};
</script>

<template>

  <h5 class="text-h5 text-center my-4 mb-8">Cadastrar com email</h5>

  <v-form class="mt-7 loginForm" @submit.prevent="cadastrar">

    <v-text-field
          v-model="firstname"
          density="comfortable"
          hide-details="auto"
          variant="outlined"
          color="primary"
          label="Nome"
    />

    <v-text-field
      v-model="email"
      :rules="emailRules"
      label="Email"
      class="mt-4 mb-4"
      required
      density="comfortable"
      hide-details="auto"
      variant="outlined"
      color="primary"
    />

    <v-text-field
      v-model="senha"
      :rules="passwordRules"
      label="Senha"
      required
      density="comfortable"
      variant="outlined"
      color="primary"
      hide-details="auto"
      :append-icon="show1 ? '$eye' : '$eyeOff'"
      :type="show1 ? 'text' : 'password'"
      @click:append="show1 = !show1"
      class="pwdInput"
    />

    <div class="d-sm-inline-flex align-center mt-2 mb-7 mb-sm-0 font-weight-bold">
      <v-checkbox
        v-model="checkbox"
        :rules="[(v: any) => !!v || 'Você precisa aceitar para continuar']"
        label="Aceito os termos de uso"
        required
        color="primary"
        class="ms-n2"
        hide-details
      />
      <a href="#" class="ml-1 text-lightText">Termos de Uso</a>
    </div>

    <v-btn color="secondary" block class="mt-2" variant="flat" size="large" type="submit">
      Criar Conta
    </v-btn>

    <v-alert type="success" class="mt-4" v-if="sucesso">
      Cadastro realizado com sucesso! Redirecionando...
    </v-alert>

    <v-alert type="error" class="mt-4" v-if="erro">
      {{ erro }}
    </v-alert>
  </v-form>

  <div class="mt-5 text-right">
    <v-divider />
    <v-btn variant="plain" to="/login" class="mt-2 text-capitalize mr-n2">
      Já tem uma conta?
    </v-btn>
  </div>
</template>

<style lang="scss">
.custom-devider {
  border-color: rgba(0, 0, 0, 0.08) !important;
}
.googleBtn {
  border-color: rgba(0, 0, 0, 0.08);
  margin: 30px 0 20px 0;
}
.outlinedInput .v-field {
  border: 1px solid rgba(0, 0, 0, 0.08);
  box-shadow: none;
}
.orbtn {
  padding: 2px 40px;
  border-color: rgba(0, 0, 0, 0.08);
  margin: 20px 15px;
}
.pwdInput {
  position: relative;
  .v-input__append {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
  }
}
</style>
