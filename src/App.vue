<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { RouterView, useRouter, useRoute } from 'vue-router'
import { initializeTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import ConfirmModal from '@/components/common/ConfirmModal.vue'

initializeTheme()

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

function syncSessionFromStorage() {
  if (!localStorage.getItem('token') && authStore.isAuthenticated) {
    authStore.logout()
    if (route.meta.requiresAuth) {
      router.replace({ name: 'Login' })
    }
  }
}

function onStorage(event: StorageEvent) {
  if (event.key === 'token' || event.key === null) {
    syncSessionFromStorage()
  }
}

function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) {
    syncSessionFromStorage()
  }
}

onMounted(() => {
  window.addEventListener('storage', onStorage)
  window.addEventListener('pageshow', onPageShow)
})

onUnmounted(() => {
  window.removeEventListener('storage', onStorage)
  window.removeEventListener('pageshow', onPageShow)
})
</script>
<template><RouterView /><Toast position="top-right"/><ConfirmModal/></template>
