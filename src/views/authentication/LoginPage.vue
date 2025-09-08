<script setup lang="ts">
import AuthLogin from './authForms/AuthLogin.vue';

const logoPath = new URL('@/assets/images/logos/logo-nova.png', import.meta.url).href
</script>

<template>
  <v-row class="h-screen" no-gutters>
    <!---Left Part-->
    <v-col cols="12" class="d-flex align-center bg-lightprimary">
      <v-container>
        <div class="pa-7 pa-sm-12">
          <v-row justify="center">
            <v-col cols="12" lg="10" xl="6" md="7">
              <v-card elevation="0" class="loginBox">
                <v-card variant="outlined">
                  <v-card-text class="pa-9">
                    <!---Left Part Logo -->
                    <v-row>
                      <v-col cols="12" class="text-center">
                        <div class="d-flex align-center justify-center">
                          <img :src="logoPath" alt="AZViewer" height="140" />
                          <span class="text-h1 font-weight-medium ">AZ Viewer</span>
                        </div>
                        <h2 class="text-secondary text-h2 mt-8">Olá, bem-vindo de volta</h2>
                        <h4 class="text-disabled text-h4 mt-3">Insira suas credenciais para continuar</h4>
                      </v-col>
                    </v-row>
                    <!---Left Part Logo -->

                    <!---Left Part Form-->
                    <AuthLogin />
                    <!---Left Part Form-->
                  </v-card-text>
                </v-card>
              </v-card>
            </v-col>
          </v-row>
        </div>
      </v-container>
    </v-col>
    <!---Left Part-->
  </v-row>
</template>
<style lang="scss">
.loginBox {
  max-width: 475px;
  margin: 0 auto;
}
</style>
