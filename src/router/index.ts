import { createRouter, createWebHistory } from 'vue-router';
import MainRoutes from './MainRoutes';
import PublicRoutes from './PublicRoutes';
import { useAuthStore } from '@/stores/auth';

// Criação do roteador com histórico do navegador e definição das rotas
export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    MainRoutes,
    PublicRoutes
  ]
});

// Tipagem opcional para o usuário, usada na store de autenticação
interface User {
  id: number;
  name: string;
}

// Tipagem auxiliar para a store de autenticação
interface AuthStore {
  user: User | null;
  returnUrl: string | null;
  login(username: string, password: string): Promise<void>;
  logout(): void;
}

// Proteção de rotas: verifica autenticação antes de cada navegação
router.beforeEach(async (to, from, next) => {
  const publicPages = ['/']; // Caminhos públicos (sem autenticação)
  const auth: AuthStore = useAuthStore();

  const isPublicPage = publicPages.includes(to.path);
  const authRequired = !isPublicPage && to.matched.some((record) => record.meta.requiresAuth);

  if (authRequired && !auth.user) {
    // Redireciona para login se não estiver autenticado
    auth.returnUrl = to.fullPath;
    next('/login');
  } else if (auth.user && to.path === '/login') {
    // Usuário autenticado tentando acessar o login: redireciona
    next({
      query: {
        ...to.query,
        redirect: auth.returnUrl !== '/' ? to.fullPath : undefined
      }
    });
  } else {
    // Acesso liberado (página pública ou usuário autenticado)
    next();
  }
});

export default router;
