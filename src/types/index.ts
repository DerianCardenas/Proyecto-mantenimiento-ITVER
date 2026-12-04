export interface User {
  id: string
  username: string
  email: string
  role: string
  fullName: string
  isActive: boolean
  mustChangePassword: boolean
  canCreateTickets?: boolean
  canEditTickets?: boolean
  createdAt?: string
}

export interface SignupPayload {
  fullName: string
  email: string
  password: string
}

export interface Building {
  id: number
  name: string
  location: string
}

export type TicketStatus = 'pending' | 'in_progress' | 'resolved' | 'closed' | 'cancelled'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export interface Ticket {
  id: string
  title: string
  description: string
  buildingId: number | null
  buildingName: string | null
  technicianName: string | null
  attentionDate: string | null
  recommendations: string | null
  observations: string | null
  folio: string | null
  requesterName: string | null
  requesterArea: string | null
  requestDate: string | null
  requestCategory: string | null
  room: string | null
  status: TicketStatus
  priority: TicketPriority
  createdBy: string | null
  assignedTo: string | null
  createdAt: string
  updatedAt: string
}

export interface TicketWithDocuments extends Ticket {
  documents: TicketDocument[]
}

export interface TicketDocument {
  id: string
  ticketId: string
  fileKey: string
  originalName: string
  mimeType: string | null
  fileSize: number | null
  uploadedBy: string | null
  uploadedAt: string
  previewUrl?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  username: string
  email: string
  password: string
  fullName: string
  role: string
}

export interface LoginResponse {
  token: string
  user: User
}

// ---- API envelopes (backend contract) ----

export interface ApiEnvelope<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedEnvelope<T> {
  success: boolean
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
  message?: string
}

// ---- Importación de PDF (solicitud de mantenimiento) ----

export interface ParsedSolicitud {
  folio: string | null
  area: string | null
  solicitante: string | null
  fecha: string | null
  categoria: string | null
  descripcion: string | null
  fechaIso: string | null
  edificio: string | null
  aula: string | null
}

export interface ImportTicketSuggestion {
  title: string
  description: string
  observations: string
  priority: TicketPriority
  parsed: ParsedSolicitud
}

// ---- Filters / stats ----

export interface TicketFilters {
  status?: TicketStatus
  priority?: TicketPriority
  buildingName?: string
  technicianName?: string
  month?: string
  page?: number
  limit?: number
  sort?: string
}

export interface StatsByKey {
  status: string
  count: number
}

export interface StatsResponse {
  byStatus: StatsByKey[]
  byPriority: StatsByKey[]
  byBuilding: { buildingName: string; count: number }[]
}
