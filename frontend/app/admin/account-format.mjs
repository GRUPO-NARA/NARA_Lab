/** Textos e datas compartilhados pelas telas de contas; datas sempre no horário de Brasília. */
export const statusLabels = { PENDING: 'Pendente', ACTIVE: 'Ativa', SUSPENDED: 'Suspensa' };
export const actionLabels = { SUSPENDED: 'Conta suspensa', REACTIVATED: 'Conta reativada', SESSION_ENDED: 'Uma sessão encerrada', ALL_SESSIONS_ENDED: 'Todas as sessões encerradas' };
const options = { timeZone: 'America/Sao_Paulo', dateStyle: 'short' };
export const formatDate = value => new Intl.DateTimeFormat('pt-BR', options).format(new Date(value));
export const formatDateTime = value => new Intl.DateTimeFormat('pt-BR', { ...options, timeStyle: 'short' }).format(new Date(value));
