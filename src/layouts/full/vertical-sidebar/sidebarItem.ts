import {
  DashboardIcon,
  BuildingWarehouseIcon,
  RoadIcon,
  BuildingIcon,
  StairsIcon,
  DoorIcon,
  PackageIcon,
  ChartBarIcon,
  ApiIcon,
  LogoutIcon,
  KeyIcon,
  ArrowsExchangeIcon,
  BoxIcon,
  AlertCircleIcon
} from 'vue-tabler-icons';

export interface menu {
  header?: string;
  title?: string;
  icon?: object;
  to?: string;
  divider?: boolean;
  chip?: string;
  chipColor?: string;
  chipVariant?: string;
  chipIcon?: string;
  children?: menu[];
  disabled?: boolean;
  type?: string;
  subCaption?: string;
}

const sidebarItem: menu[] = [
  { header: 'Dashboard' },
  {    title: 'Default',
    icon: DashboardIcon,
    to: '/dashboard/default'
  },
  { divider: true },
  { header: 'Gestão do Armazém' },
  {
    title: 'Depósitos',
    icon: BuildingWarehouseIcon,
    to: '/depositos'
  },
  {
    title: 'Ruas',
    icon: RoadIcon,
    to: '/ruas'
  },
  {
    title: 'Prédios',
    icon: BuildingIcon,
    to: '/predios'
  },
  {
    title: 'Andares',
    icon: StairsIcon,
    to: '/andares'
  },
  {
    title: 'Apartamentos',
    icon: DoorIcon,
    to: '/apartamentos'
  },
  {
    title: 'Produtos',
    icon: PackageIcon,
    to: '/produtos'
  },
  {
    title: 'Movimentações',
    icon: ArrowsExchangeIcon,
    to: '/movimentacoes'
  },
  {
    title: 'Estoque',
    icon: BoxIcon,
    to: '/estoque'
  },
  {
    title: 'Alertas',
    icon: AlertCircleIcon,
    to: '/alertas'
  },
  { divider: true },
  { header: 'Integrações' },
  {
    title: 'WMS',
    icon: ApiIcon,
    to: '/integracoes'
  },
  { divider: true },
  { header: 'Usuários' },
  {
    title: 'Listar Usuários',
    icon: KeyIcon,
    to: '/usuarios'
  },
];

export default sidebarItem;
