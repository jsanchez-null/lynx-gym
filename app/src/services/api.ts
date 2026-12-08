import axios, { type AxiosResponse } from 'axios';

import { clearAuthToken, getAuthToken, saveAuthToken } from './authToken';

export interface ApiResponse<T> {
  ok: boolean;
  data: T | null;
  error: string | null;
}

export interface UsuarioDto {
  id: number;
  nombre: string;
  correo: string;
  rol: 'socio' | 'trabajador' | 'administrador';
  telefono: string | null;
}

export interface LoginRequest {
  correo: string;
  contrasena: string;
}

export interface LoginResponse {
  token: string;
  usuario: UsuarioDto;
}

export interface CrearUsuarioRequest {
  nombre: string;
  correo: string;
  contrasena: string;
  telefono?: string | null;
}

export type TipoMembresia = string;
export type MetodoPago = 'efectivo' | 'credito' | 'debito' | 'transferencia';

export interface CrearMembresiaRequest {
  usuarioId: number;
  tipo: TipoMembresia;
  promoId: number | null;
  monto: number;
  metodo: MetodoPago;
}

export interface PrecioMembresiaDto {
  id: number;
  tipo: TipoMembresia;
  nombre: string;
  duracionDias: number;
  monto: number;
  activo: boolean;
}

export interface PlanMembresiaRequest {
  tipo: string;
  nombre: string;
  duracionDias: number;
  monto: number;
  activo: boolean;
}

export interface RegistrarSocioCompletoRequest {
  nombre: string;
  correo: string;
  contrasena: string;
  telefono: string | null;
  tipo: TipoMembresia;
  promoId: number | null;
  monto: number;
  metodo: MetodoPago;
}

export interface MembresiaDto {
  id: number;
  tipo: string;
  promoTitulo: string | null;
  fechaInicio: string;
  fechaFin: string;
  estado: 'activa' | 'vencida' | 'suspendida';
  diasRestantes: number;
  codigoQr: string;
}

export interface RegistroSocioDto {
  usuario: UsuarioDto;
  membresia: MembresiaDto;
  montoCobrado: number;
  metodo: MetodoPago;
}

export interface PromoDto {
  id: number;
  titulo: string;
  descripcion: string | null;
  descuento: number;
  fechaInicio: string;
  fechaFin: string;
}

export type PromoRequest = Omit<PromoDto, 'id'>;

export type PeriodoVentas = 'dia' | 'semana' | 'mes';

export interface VentasResumenDto {
  total: number;
  membresiasActivas: number;
  sociosDentro: number;
}

export interface AccesoDto {
  id: number;
  membresiaId: number;
  fechaHoraEntrada: string;
  fechaHoraSalida: string | null;
  duracionMinutos: number | null;
}

export interface ActividadSocioDto {
  minutosHoy: number;
  minutosSemana: number;
  promedioMinutosPorVisita: number;
  visitasCompletadas: number;
  visitasSemana: number;
  historial: AccesoDto[];
}

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  if (!config.baseURL?.trim()) {
    throw new Error(
      'Falta EXPO_PUBLIC_API_URL. Configura la URL de la API en app/.env.local.',
    );
  }

  const token = await getAuthToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

function unwrapResponse<T>(response: AxiosResponse<ApiResponse<T>>): T {
  const payload = response.data;

  if (!payload?.ok) {
    throw new Error(payload?.error || 'La API rechazó la solicitud.');
  }

  if (payload.data === null || payload.data === undefined) {
    throw new Error('La API devolvió una respuesta sin datos.');
  }

  return payload.data;
}

export async function iniciarSesion(request: LoginRequest): Promise<LoginResponse> {
  const response = await api.post<ApiResponse<LoginResponse>>('/api/auth/login', request);
  const login = unwrapResponse(response);
  await saveAuthToken(login.token);
  return login;
}

export async function cerrarSesion(): Promise<void> {
  await clearAuthToken();
}

export async function registrarSocio(request: CrearUsuarioRequest): Promise<UsuarioDto> {
  const response = await api.post<ApiResponse<UsuarioDto>>('/api/usuarios', request);
  return unwrapResponse(response);
}

export async function registrarSocioCompleto(
  request: RegistrarSocioCompletoRequest,
): Promise<RegistroSocioDto> {
  const response = await api.post<ApiResponse<RegistroSocioDto>>(
    '/api/admin/socios',
    request,
  );
  return unwrapResponse(response);
}

export async function obtenerPreciosMembresia(): Promise<PrecioMembresiaDto[]> {
  const response = await api.get<ApiResponse<PrecioMembresiaDto[]>>('/api/precios');
  return unwrapResponse(response);
}

export async function actualizarPreciosMembresia(
  precios: PrecioMembresiaDto[],
): Promise<PrecioMembresiaDto[]> {
  const response = await api.put<ApiResponse<PrecioMembresiaDto[]>>('/api/precios', {
    precios,
  });
  return unwrapResponse(response);
}

export async function crearPlanMembresia(
  request: PlanMembresiaRequest,
): Promise<PrecioMembresiaDto> {
  const response = await api.post<ApiResponse<PrecioMembresiaDto>>('/api/precios', request);
  return unwrapResponse(response);
}

export async function actualizarPlanMembresia(
  id: number,
  request: PlanMembresiaRequest,
): Promise<PrecioMembresiaDto> {
  const response = await api.put<ApiResponse<PrecioMembresiaDto>>(
    `/api/precios/${id}`,
    request,
  );
  return unwrapResponse(response);
}

export async function eliminarPlanMembresia(id: number): Promise<void> {
  const response = await api.delete<ApiResponse<object>>(`/api/precios/${id}`);
  unwrapResponse(response);
}

export async function obtenerMiUsuario(): Promise<UsuarioDto> {
  const response = await api.get<ApiResponse<UsuarioDto>>('/api/usuarios/mia');
  return unwrapResponse(response);
}

export async function asignarMembresia(
  request: CrearMembresiaRequest,
): Promise<MembresiaDto> {
  const response = await api.post<ApiResponse<MembresiaDto>>(
    '/api/admin/membresias',
    request,
  );
  return unwrapResponse(response);
}

export async function obtenerMiMembresia(): Promise<MembresiaDto> {
  const response = await api.get<ApiResponse<MembresiaDto>>('/api/membresias/mia');
  return unwrapResponse(response);
}

export async function obtenerMiActividad(): Promise<ActividadSocioDto> {
  const response = await api.get<ApiResponse<ActividadSocioDto>>(
    '/api/usuarios/mia/actividad',
  );
  return unwrapResponse(response);
}

export async function obtenerAforo(): Promise<number> {
  const response = await api.get<ApiResponse<number>>('/api/aforo');
  return unwrapResponse(response);
}

export async function obtenerPromosVigentes(): Promise<PromoDto[]> {
  const response = await api.get<ApiResponse<PromoDto[]>>('/api/promos');
  return unwrapResponse(response);
}

export async function crearPromo(request: PromoRequest): Promise<PromoDto> {
  const response = await api.post<ApiResponse<PromoDto>>('/api/promos', request);
  return unwrapResponse(response);
}

export async function actualizarPromo(
  id: number,
  request: PromoRequest,
): Promise<PromoDto> {
  const response = await api.put<ApiResponse<PromoDto>>(`/api/promos/${id}`, request);
  return unwrapResponse(response);
}

export async function eliminarPromo(id: number): Promise<void> {
  const response = await api.delete<ApiResponse<object>>(`/api/promos/${id}`);
  unwrapResponse(response);
}

export async function registrarCheckIn(codigoQr: string): Promise<AccesoDto> {
  const response = await api.post<ApiResponse<AccesoDto>>('/api/accesos/check-in', {
    codigoQr,
  });
  return unwrapResponse(response);
}

export async function registrarCheckOut(codigoQr: string): Promise<AccesoDto> {
  const response = await api.post<ApiResponse<AccesoDto>>('/api/accesos/check-out', {
    codigoQr,
  });
  return unwrapResponse(response);
}

export async function obtenerVentasResumen(
  periodo: PeriodoVentas,
): Promise<VentasResumenDto> {
  const response = await api.get<ApiResponse<VentasResumenDto>>('/api/dueno/ventas', {
    params: { periodo },
  });
  return unwrapResponse(response);
}

export interface SocioResumenDto {
  id: number;
  nombre: string;
  correo: string;
  telefono: string | null;
  tipoMembresia: string | null;
  estadoMembresia: string | null;
  fechaFin: string | null;
}

export interface UltimoPagoDto {
  id: number;
  monto: number;
  fechaPago: string;
  metodo: string;
}

export interface SocioDetalleDto {
  usuario: UsuarioDto;
  membresia: MembresiaDto | null;
  ultimoPago: UltimoPagoDto | null;
  ultimosAccesos: AccesoDto[];
}

export async function obtenerSociosResumen(): Promise<SocioResumenDto[]> {
  const response = await api.get<ApiResponse<SocioResumenDto[]>>('/api/usuarios/socios');
  return unwrapResponse(response);
}

export async function obtenerDetalleSocio(id: number): Promise<SocioDetalleDto> {
  const response = await api.get<ApiResponse<SocioDetalleDto>>(`/api/usuarios/socios/${id}`);
  return unwrapResponse(response);
}

export function obtenerMensajeError(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const apiError = error.response?.data?.error;
    if (apiError) {
      return apiError;
    }

    if (error.response) {
      return `La solicitud falló (HTTP ${error.response.status}).`;
    }

    return 'No se pudo conectar con la API. Revisa la red y la URL configurada.';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error inesperado.';
}
