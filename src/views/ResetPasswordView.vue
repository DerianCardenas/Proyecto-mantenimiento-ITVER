<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'primevue/usetoast'
import { useAuthService } from '@/services/auth.service'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { resetPassword } = useAuthService()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token.trim() : ''))
const password = ref('')
const confirmPassword = ref('')
const errors = ref<Record<string, string>>({})
const loading = ref(false)
const done = ref(false)

function validate() {
  const next: Record<string, string> = {}
  if (password.value.length < 8) next.password = 'La contraseña debe tener al menos 8 caracteres'
  if (confirmPassword.value !== password.value) next.confirmPassword = 'Las contraseñas no coinciden'
  errors.value = next
  return Object.keys(next).length === 0
}

async function onSubmit() {
  if (!token.value || !validate()) return
  loading.value = true
  try {
    await resetPassword(token.value, password.value)
    done.value = true
    toast.add({
      severity: 'success',
      summary: 'Contraseña actualizada',
      detail: 'Ya puedes iniciar sesión con tu nueva contraseña.',
      life: 4500,
    })
    setTimeout(() => {
      router.replace({ name: 'Login' })
    }, 1500)
  } catch (err) {
    toast.add({
      severity: 'error',
      summary: 'No se pudo restablecer la contraseña',
      detail: err instanceof Error ? err.message : 'El enlace puede haber expirado. Solicita uno nuevo.',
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
        <h1>Define tu nueva contraseña.</h1>
        <p>Usa al menos 8 caracteres que sean fáciles de recordar para ti y seguros para tu cuenta.</p>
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
          <h2>Restablecer contraseña</h2>
          <p v-if="!token">El enlace de recuperación no es válido o está incompleto.</p>
          <p v-else-if="done">Tu contraseña se actualizó correctamente. Redirigiendo…</p>
          <p v-else>Escribe y confirma tu nueva contraseña.</p>
        </div>

        <div v-if="!token" class="auth-info-box" role="alert">
          <i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>
          <div>
            <strong>Enlace inválido</strong>
            <p>Solicita un nuevo correo de recuperación para continuar.</p>
          </div>
        </div>

        <form v-else-if="!done" class="flex flex-column" @submit.prevent="onSubmit">
          <div>
            <label for="reset-password">Nueva contraseña</label>
            <Password
              inputId="reset-password"
              v-model="password"
              autocomplete="new-password"
              class="w-full"
              placeholder="Al menos 8 caracteres"
              :toggleMask="true"
              :feedback="false"
              :aria-invalid="!!errors.password"
            />
            <span v-if="errors.password" class="field-error" role="alert">{{ errors.password }}</span>
          </div>

          <div>
            <label for="reset-confirm">Confirmar contraseña</label>
            <Password
              inputId="reset-confirm"
              v-model="confirmPassword"
              autocomplete="new-password"
              class="w-full"
              placeholder="Repite la nueva contraseña"
              :toggleMask="true"
              :feedback="false"
              :aria-invalid="!!errors.confirmPassword"
            />
            <span v-if="errors.confirmPassword" class="field-error" role="alert">{{ errors.confirmPassword }}</span>
          </div>

          <Button
            :label="loading ? 'Guardando…' : 'Guardar nueva contraseña'"
            type="submit"
            severity="primary"
            :loading="loading"
          />
        </form>

        <p class="auth-switch mt-md">
          <RouterLink v-if="!token" to="/forgot-password">Solicitar nuevo enlace</RouterLink>
          <RouterLink v-else to="/login">Ir a iniciar sesión</RouterLink>
        </p>
      </section>
    </main>
  </div>
</template>
