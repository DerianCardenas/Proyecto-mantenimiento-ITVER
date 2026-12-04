<script setup lang="ts">
import {ref,computed,onMounted} from 'vue'
import {useRouter,useRoute} from 'vue-router'
import {useToast} from 'primevue/usetoast'
import {useTicketsStore} from '@/stores/tickets'
import {useAuthStore} from '@/stores/auth'
import {useConfirmDialog} from '@/composables/useConfirmDialog'
import {formatDateOnly,formatDateTime} from '@/utils/dates'
import BaseLayout from '@/components/common/BaseLayout.vue'
import BaseButton from '@/components/common/BaseButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import DocumentUpload from '@/components/Tickets/DocumentUpload.vue'
import LinkTechnicianModal from '@/components/Tickets/LinkTechnicianModal.vue'
import type { Ticket, TicketStatus, TicketDocument } from '@/types'
const ticketsStore=useTicketsStore(),authStore=useAuthStore(),router=useRouter(),route=useRoute(),toast=useToast(),{confirm}=useConfirmDialog()
const ticket=ref<Ticket|null>(null),documents=ref<TicketDocument[]>([]),loading=ref(false),statusChanging=ref(false),showLink=ref(false)
function onLinked(){showLink.value=false;loadData()}
const statusOptions:{label:string;value:TicketStatus}[]=[{label:'Pendiente',value:'pending'},{label:'En progreso',value:'in_progress'},{label:'Resuelto',value:'resolved'},{label:'Cerrado',value:'closed'},{label:'Cancelado',value:'cancelled'}]
const priorityLabels:Record<string,string>={low:'Baja',medium:'Media',high:'Alta',urgent:'Urgente'}
async function loadData(){loading.value=true;try{await ticketsStore.loadTicket(String(route.params.id));ticket.value=ticketsStore.currentTicket;documents.value=await ticketsStore.listDocuments(String(route.params.id))}finally{loading.value=false}}
async function changeStatus(status:TicketStatus){if(!ticket.value||ticket.value.status===status)return;if(!authStore.isAdmin&&status==='resolved'&&!hasOwnEvidence.value){toast.add({severity:'warn',summary:'Falta evidencia',detail:'Sube evidencia del trabajo realizado antes de marcar el ticket como resuelto.',life:5000});return};const label=statusOptions.find((option)=>option.value===status)?.label||status;const accepted=await confirm({title:'Cambiar estado del ticket',message:`¿Deseas cambiar el estado de este ticket a «${label}»?`,confirmLabel:'Cambiar estado'});if(!accepted)return;statusChanging.value=true;try{await ticketsStore.changeStatus(String(route.params.id),status);ticket.value=ticketsStore.currentTicket;toast.add({severity:'success',summary:'Estado actualizado',detail:`El ticket ahora está ${label.toLocaleLowerCase('es-MX')}.`,life:3200})}catch(error){toast.add({severity:'error',summary:'No se pudo cambiar el estado',detail:error instanceof Error?error.message:'Inténtalo de nuevo.',life:4500})}finally{statusChanging.value=false}}
const statusButtons=computed(()=>authStore.isAdmin?statusOptions:statusOptions.filter(o=>o.value==='in_progress'||o.value==='resolved'))
const techLocked=computed(()=>!authStore.isAdmin&&(ticket.value?.status==='closed'||ticket.value?.status==='cancelled'))
const hasOwnEvidence=computed(()=>documents.value.some(d=>d.uploadedBy===authStore.user?.id))
onMounted(loadData)
</script>
<template><BaseLayout>
<div v-if="loading" class="empty-state" role="status"><ProgressSpinner/><p class="mt-md">Cargando información…</p></div>
<section v-else-if="ticket !== null" class="detail-page">
<div class="detail-title-row"><div class="detail-title"><BaseButton label="Volver" icon="fa-solid fa-arrow-left" severity="secondary" @click="router.push('/tickets')"/><div><span :class="['status-chip','is-'+ticket!.status]">{{statusOptions.find(o=>o.value===ticket!.status)?.label}}</span><h2>{{ticket!.title}}</h2></div></div><RouterLink v-if="authStore.canEditTickets" :to="{name:'TicketEdit',params:{id:ticket!.id}}" aria-label="Editar ticket" title="Editar ticket"><Button icon="fa-regular fa-pen-to-square" severity="secondary" outlined aria-label="Editar ticket"/></RouterLink></div>
<div class="detail-layout"><div class="detail-stack detail-main">
<BaseCard class="ord-info" title="Información de la solicitud" icon="fa-solid fa-circle-info">
<div class="detail-grid"><div><span class="detail-item-label">Estado</span><span :class="['status-chip','is-'+ticket!.status]">{{statusOptions.find(o=>o.value===ticket!.status)?.label}}</span></div><div><span class="detail-item-label">Prioridad</span><span :class="['priority-chip','is-'+ticket!.priority]">{{priorityLabels[ticket!.priority]||ticket!.priority}}</span></div><div><span class="detail-item-label">Edificio</span><span class="detail-item-value">{{ticket!.buildingName||'Sin especificar'}}</span></div><div><span class="detail-item-label">Técnico asignado</span><span class="detail-item-value">{{ticket!.technicianName||'Sin asignar'}}</span></div><div><span class="detail-item-label">Fecha de atención</span><span class="detail-item-value">{{formatDateOnly(ticket!.attentionDate,{day:'numeric',month:'long',year:'numeric'})}}</span></div><div><span class="detail-item-label">Fecha de creación</span><span class="detail-item-value">{{formatDateTime(ticket!.createdAt,{day:'numeric',month:'long',year:'numeric'})}}</span></div></div>
<div v-if="ticket!.folio||ticket!.requesterName||ticket!.requestDate||ticket!.requestCategory||ticket!.room" class="detail-description"><h4>Datos de la solicitud</h4><div class="detail-grid"><div v-if="ticket!.folio"><span class="detail-item-label">Folio</span><span class="detail-item-value">{{ticket!.folio}}</span></div><div v-if="ticket!.requestDate"><span class="detail-item-label">Fecha de solicitud</span><span class="detail-item-value">{{formatDateOnly(ticket!.requestDate,{day:'numeric',month:'long',year:'numeric'})}}</span></div><div v-if="ticket!.requestCategory"><span class="detail-item-label">Categoría</span><span class="detail-item-value">{{ticket!.requestCategory}}</span></div><div v-if="ticket!.room"><span class="detail-item-label">Aula / espacio</span><span class="detail-item-value">{{ticket!.room}}</span></div><div v-if="ticket!.requesterArea"><span class="detail-item-label">Área solicitante</span><span class="detail-item-value">{{ticket!.requesterArea}}</span></div><div v-if="ticket!.requesterName"><span class="detail-item-label">Solicitante</span><span class="detail-item-value">{{ticket!.requesterName}}</span></div></div></div><div class="detail-description"><h4>Descripción</h4><p>{{ticket!.description}}</p></div><div v-if="ticket!.recommendations" class="detail-description"><h4>Recomendaciones</h4><p>{{ticket!.recommendations}}</p></div><div v-if="ticket!.observations" class="detail-description"><h4>Observaciones</h4><p>{{ticket!.observations}}</p></div>
</BaseCard>
<BaseCard class="ord-docs" :title="authStore.isAdmin?'Documentos adjuntos':'Evidencia y documentos'" icon="fa-regular fa-folder-open"><DocumentUpload :ticketId="ticket.id" :documents="documents" :evidence-mode="!authStore.isAdmin" :own-count="documents.filter(d=>d.uploadedBy===authStore.user?.id).length" :current-user-id="authStore.user?.id" :is-admin="authStore.isAdmin" :ticket-status="ticket.status" @uploaded="loadData"/></BaseCard>
</div>
<aside class="detail-aside">
<BaseCard class="ord-status" title="Cambiar estado" icon="fa-solid fa-arrow-right-arrow-left"><p v-if="!authStore.isAdmin" class="text-small text-muted">Para marcar el ticket como resuelto debes subir antes evidencia del trabajo realizado.</p><div class="status-actions"><Button v-for="option in statusButtons" :key="option.value" :label="option.label" :severity="option.value===ticket.status?'primary':'secondary'" :outlined="option.value!==ticket.status" :disabled="statusChanging||techLocked||option.value===ticket.status" :loading="statusChanging&&option.value!==ticket.status" @click="changeStatus(option.value)"/></div></BaseCard>
<BaseCard v-if="authStore.isAdmin" class="ord-tech" title="Técnico asignado" icon="fa-solid fa-user-gear"><div class="link-technician-card"><div><span class="detail-item-label">Técnico</span><span class="detail-item-value">{{ticket!.technicianName||'Sin asignar'}}</span></div><BaseButton v-if="authStore.isAdmin" :label="ticket!.technicianName?'Cambiar técnico':'Vincular técnico'" icon="fa-solid fa-link" severity="secondary" @click="showLink=true"/></div></BaseCard>
<BaseCard class="ord-summary" title="Resumen" icon="fa-solid fa-list-check"><div class="summary-list"><div class="summary-row"><span>ID del ticket</span><strong>{{ticket!.id}}</strong></div><div class="summary-row"><span>Creado por</span><strong>{{ticket!.createdBy||'No disponible'}}</strong></div><div class="summary-row"><span>Asignado a</span><strong>{{ticket!.technicianName||'Sin asignar'}}</strong></div><div class="summary-row"><span>Última actualización</span><strong>{{formatDateTime(ticket!.updatedAt,{day:'numeric',month:'long',year:'numeric'})}}</strong></div></div></BaseCard>
</aside>
</div>
<LinkTechnicianModal v-if="showLink" :ticketId="ticket!.id" :initialName="ticket!.technicianName" @close="showLink=false" @linked="onLinked"/>
</section>
</BaseLayout></template>
<style scoped>
.link-technician-card{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
</style>
