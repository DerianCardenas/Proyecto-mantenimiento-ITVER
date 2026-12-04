<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useTicketService } from '@/services/ticket.service'
import { useConfirmDialog } from '@/composables/useConfirmDialog'
import type { TicketDocument, TicketStatus } from '@/types'

const props = defineProps<{
  ticketId: string
  documents: TicketDocument[]
  evidenceMode?: boolean
  ownCount?: number
  currentUserId?: string | null
  isAdmin?: boolean
  ticketStatus?: TicketStatus
}>()

const emit = defineEmits<{ (e: 'uploaded'): void }>()
const toast = useToast()
const { confirm } = useConfirmDialog()
const { uploadDocument, getDownloadUrl, deleteDocument } = useTicketService()

const uploading = ref(false)
const deletingId = ref<string | null>(null)
const previewDoc = ref<TicketDocument | null>(null)
const previewUrl = ref<string | null>(null)
const loadingPreview = ref(false)

function isImage(doc: TicketDocument): boolean {
  if (doc.mimeType?.startsWith('image/')) return true
  return /\.(jpe?g|png|gif|webp)$/i.test(doc.originalName || '')
}

const imageDocuments = computed(() => props.documents.filter(isImage))
const previewIndex = computed(() =>
  previewDoc.value ? imageDocuments.value.findIndex((d) => d.id === previewDoc.value?.id) : -1
)

function canDeleteDocument(doc: TicketDocument): boolean {
  if (props.isAdmin) return true
  if (!props.currentUserId || doc.uploadedBy !== props.currentUserId) return false
  if (props.ticketStatus === 'closed' || props.ticketStatus === 'cancelled') return false
  if (props.ticketStatus === 'resolved') return (props.ownCount || 0) > 1
  return true
}

function isLastResolvedEvidence(doc: TicketDocument): boolean {
  if (props.isAdmin) return false
  return Boolean(
    props.currentUserId &&
      doc.uploadedBy === props.currentUserId &&
      props.ticketStatus === 'resolved' &&
      (props.ownCount || 0) <= 1
  )
}

async function onFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  if (!target.files?.length) return
  const file = target.files[0]
  if (props.evidenceMode) {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.add({ severity: 'warn', summary: 'Formato no permitido', detail: 'La evidencia debe ser una foto JPG o PNG.', life: 4000 })
      target.value = ''
      return
    }
    if ((props.ownCount || 0) >= 5) {
      toast.add({ severity: 'warn', summary: 'Límite alcanzado', detail: 'Solo puedes subir hasta 5 fotos de evidencia.', life: 4000 })
      target.value = ''
      return
    }
  }
  const maxMb = props.evidenceMode ? 5 : 10
  if (file.size > maxMb * 1024 * 1024) {
    toast.add({ severity: 'warn', summary: 'Archivo demasiado grande', detail: `El archivo no puede superar los ${maxMb} MB.`, life: 4000 })
    target.value = ''
    return
  }
  const data = new FormData()
  data.append('file', file)
  uploading.value = true
  try {
    await uploadDocument(props.ticketId, data)
    emit('uploaded')
    toast.add({ severity: 'success', summary: props.evidenceMode ? 'Evidencia cargada' : 'Documento cargado', life: 3000 })
  } catch (error) {
    toast.add({ severity: 'error', summary: 'No se pudo cargar el documento', detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.', life: 4500 })
  } finally {
    uploading.value = false
    target.value = ''
  }
}

async function openPreview(doc: TicketDocument) {
  if (!isImage(doc)) {
    try {
      const url = doc.previewUrl || (await getDownloadUrl(doc.fileKey)).previewUrl || (await getDownloadUrl(doc.fileKey)).downloadUrl
      window.open(url, '_blank', 'noopener')
    } catch (error) {
      toast.add({ severity: 'error', summary: 'No se pudo abrir el documento', detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.', life: 4500 })
    }
    return
  }

  previewDoc.value = doc
  if (doc.previewUrl) {
    previewUrl.value = doc.previewUrl
    loadingPreview.value = false
    return
  }

  previewUrl.value = null
  loadingPreview.value = true
  try {
    const res = await getDownloadUrl(doc.fileKey)
    previewUrl.value = res.previewUrl || res.downloadUrl
  } catch (error) {
    previewDoc.value = null
    toast.add({ severity: 'error', summary: 'No se pudo cargar la vista previa', detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.', life: 4500 })
  } finally {
    loadingPreview.value = false
  }
}

function closePreview() {
  previewDoc.value = null
  previewUrl.value = null
}

function stepPreview(delta: number) {
  if (!imageDocuments.value.length || previewIndex.value === -1) return
  const nextIndex = (previewIndex.value + delta + imageDocuments.value.length) % imageDocuments.value.length
  void openPreview(imageDocuments.value[nextIndex])
}

async function download(doc: TicketDocument) {
  try {
    const { downloadUrl } = await getDownloadUrl(doc.fileKey)
    window.open(downloadUrl, '_blank', 'noopener')
  } catch (error) {
    toast.add({ severity: 'error', summary: 'No se pudo descargar el documento', detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.', life: 4500 })
  }
}

async function removeDoc(doc: TicketDocument) {
  const accepted = await confirm({
    title: 'Eliminar archivo',
    message: `¿Deseas eliminar «${doc.originalName}»? Esta acción no se puede deshacer.`,
    confirmLabel: 'Eliminar',
    danger: true,
  })
  if (!accepted) return

  deletingId.value = doc.id
  try {
    await deleteDocument(doc.id)
    if (previewDoc.value?.id === doc.id) closePreview()
    toast.add({ severity: 'success', summary: 'Archivo eliminado', life: 3000 })
    emit('uploaded')
  } catch (error) {
    toast.add({ severity: 'error', summary: 'No se pudo eliminar el archivo', detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.', life: 4500 })
  } finally {
    deletingId.value = null
  }
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function onKeyDown(event: KeyboardEvent) {
  if (!previewDoc.value) return
  if (event.key === 'Escape') closePreview()
  else if (event.key === 'ArrowRight' && imageDocuments.value.length > 1) stepPreview(1)
  else if (event.key === 'ArrowLeft' && imageDocuments.value.length > 1) stepPreview(-1)
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onUnmounted(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <div class="document-upload">
    <div class="flex flex-column gap-sm">
      <div class="flex flex-wrap gap-md" style="align-items:center">
        <label
          for="fileInput"
          :class="['document-upload-trigger', { 'is-disabled': uploading || (evidenceMode && (ownCount || 0) >= 5) || (!isAdmin && (ticketStatus === 'closed' || ticketStatus === 'cancelled')) }]"
        >
          <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i>
          {{ evidenceMode ? 'Subir evidencia' : 'Subir documento' }}
        </label>
        <input
          id="fileInput"
          class="visually-hidden-input"
          type="file"
          :accept="evidenceMode ? '.jpg,.jpeg,.png' : '.pdf,.jpg,.png,.doc,.docx'"
          :disabled="uploading || (evidenceMode && (ownCount || 0) >= 5) || (!isAdmin && (ticketStatus === 'closed' || ticketStatus === 'cancelled'))"
          @change="onFileChange"
        />
        <span class="text-small text-muted">
          {{ evidenceMode ? `Fotos JPG o PNG · Máximo 5 MB c/u · ${ownCount || 0}/5 subidas` : 'PDF, JPG, PNG o DOC · Máximo 10 MB' }}
        </span>
      </div>

      <div v-if="uploading" class="flex-center gap-sm" role="status">
        <ProgressSpinner />
        <span class="text-small">Subiendo archivo…</span>
      </div>

      <div v-if="documents.length" class="documents-list mt-sm flex flex-column gap-sm">
        <div v-for="doc in documents" :key="doc.id" class="document-item">
          <button
            v-if="isImage(doc) && doc.previewUrl"
            type="button"
            class="document-thumb-btn"
            :aria-label="`Ver ${doc.originalName}`"
            title="Ver imagen"
            @click="openPreview(doc)"
          >
            <img :src="doc.previewUrl" :alt="doc.originalName" class="document-thumb" loading="lazy" />
          </button>
          <i v-else :class="[isImage(doc) ? 'fa-regular fa-image' : 'fa-regular fa-file-lines']" style="color:var(--primary)" aria-hidden="true"></i>

          <div class="document-meta">
            <span class="document-name">{{ doc.originalName }}</span>
            <span class="text-small text-muted">{{ formatSize(doc.fileSize || 0) }}</span>
          </div>

          <div class="document-actions">
            <Button
              icon="fa-regular fa-eye"
              text
              rounded
              :aria-label="isImage(doc) ? 'Ver imagen' : 'Abrir documento'"
              :title="isImage(doc) ? 'Ver imagen sin descargar' : 'Abrir en nueva pestaña'"
              @click="openPreview(doc)"
            />
            <Button
              icon="fa-solid fa-download"
              text
              rounded
              aria-label="Descargar documento"
              title="Descargar"
              @click="download(doc)"
            />
            <Button
              v-if="canDeleteDocument(doc)"
              icon="fa-regular fa-trash-can"
              text
              rounded
              severity="danger"
              :loading="deletingId === doc.id"
              :disabled="deletingId !== null"
              aria-label="Eliminar archivo"
              title="Eliminar archivo"
              @click="removeDoc(doc)"
            />
            <span
              v-else-if="isLastResolvedEvidence(doc)"
              class="text-small text-muted"
              title="Sube otra foto primero si deseas reemplazar la única evidencia de un ticket resuelto"
            >
              <i class="fa-solid fa-lock" aria-hidden="true"></i>
            </span>
          </div>
        </div>
      </div>

      <p v-else class="text-small text-muted mt-sm">Todavía no hay documentos adjuntos.</p>
    </div>

    <Teleport to="body">
      <div v-if="previewDoc" class="lightbox-backdrop" role="dialog" aria-modal="true" :aria-label="previewDoc.originalName" @click.self="closePreview">
        <div class="lightbox-panel">
          <div class="lightbox-header">
            <span class="lightbox-title">{{ previewDoc.originalName }}</span>
            <div class="lightbox-controls">
              <span v-if="imageDocuments.length > 1" class="lightbox-counter">{{ previewIndex + 1 }} / {{ imageDocuments.length }}</span>
              <Button icon="fa-solid fa-download" text rounded aria-label="Descargar imagen" title="Descargar" @click="download(previewDoc)" />
              <Button
                v-if="canDeleteDocument(previewDoc)"
                icon="fa-regular fa-trash-can"
                text
                rounded
                severity="danger"
                aria-label="Eliminar imagen"
                title="Eliminar"
                @click="removeDoc(previewDoc)"
              />
              <button type="button" class="modal-close" aria-label="Cerrar vista previa" @click="closePreview">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <div class="lightbox-body">
            <button
              v-if="imageDocuments.length > 1"
              type="button"
              class="lightbox-nav lightbox-nav--prev"
              aria-label="Imagen anterior"
              @click="stepPreview(-1)"
            >
              <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
            </button>

            <div v-if="loadingPreview" class="lightbox-loading" role="status">
              <ProgressSpinner />
            </div>
            <img v-else-if="previewUrl" :src="previewUrl" :alt="previewDoc.originalName" class="lightbox-image" />

            <button
              v-if="imageDocuments.length > 1"
              type="button"
              class="lightbox-nav lightbox-nav--next"
              aria-label="Imagen siguiente"
              @click="stepPreview(1)"
            >
              <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
