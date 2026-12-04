<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useAuthService } from '@/services/auth.service'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const toast = useToast()
const { forgotPassword } = useAuthService()

const email = ref('')
const error = ref('')
const loading = ref(false)
const sent = ref(false)

function validate() {
  const value = email.value.trim()
  if (!value) {
    error.value = 'El correo electrónico es obligatorio'
    return false
  }
  if (!/\S+@\S+\.\S+/.test(value)) {
    error.value = 'Ingresa un correo electrónico válido'
    return false
  }
  error.value = ''
  return true
}

async function onSubmit() {
  if (!validate()) return
  loading.value = true
  try {
    await forgotPassword(email.value.trim().toLowerCase())
    sent.value = true
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'No se pudo enviar el enlace',
      detail: err instanceof Error ? err.message : 'Inténtalo de nuevo más tarde.',
      life: 5000,
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <aside class="auth-aside">
      <div class="auth-brand">
        <div class="brand-mark"><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true"></i></div>
        <div>
          <div class="auth-brand-name">SGM-ITVER</div>
          <div class="auth-brand-caption">Gestión de mantenimiento</div>
        </div>
      </div>
      <div class="auth-aside-content">
        <h1>Recupera el acceso a tu cuenta.</h1>
        <p>Te enviaremos un enlace temporal a tu correo registrado para crear una contraseña nueva.</p>
      </div>
      <div class="auth-aside-note">Instituto Tecnológico de Veracruz · {{ new Date().getFullYear() }}</div>
    </aside>

    <main class="auth-main">
      <div class="auth-theme-control"><ThemeToggle /></div>
      <section class="auth-form">
        <div class="auth-mobile-brand">
          <span class="brand-mark"><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true"></i></span>
          SGM-ITVER
        </div>

        <div class="auth-form-header">
          <h2>¿Olvidaste tu contraseña?</h2>
          <p v-if="!sent">Ingresa tu correo electrónico y te enviaremos instrucciones para restablecerla.</p>
          <p v-else>Revisa tu bandeja de entrada y carpeta de correo no deseado.</p>
        </div>

        <div v-if="sent" class="auth-info-box" role="status">
          <i class="fa-regular fa-envelope-open" aria-hidden="true"></i>
          <div>
            <strong>Solicitud enviada</strong>
            <p>Si el correo <b>{{ email.trim().toLowerCase() }}</b> está registrado, recibirás un enlace válido por 60 minutos.</p>
          </div>
        </div>

        <form v-else class="flex flex-column" @submit.prevent="onSubmit">
          <div>
            <label for="forgot-email">Correo electrónico</label>
            <InputText
              id="forgot-email"
              v-model="email"
              type="email"
              autocomplete="email"
              autocapitalize="none"
              spellcheck="false"
              class="w-full"
              placeholder="nombre@itver.edu.mx"
              autofocus
              :aria-invalid="!!error"
            />
            <span v-if="error" class="field-error" role="alert">{{ error }}</span>
          </div>

          <Button
            :label="loading ? 'Enviando enlace…' : 'Enviar enlace de recuperación'"
            type="submit"
            severity="primary"
            :loading="loading"
          />
        </form>

        <p class="auth-switch mt-md">
          <RouterLink to="/login">Volver a iniciar sesión</RouterLink>
        </p>
      </section>
    </main>
  </div>
</template>
