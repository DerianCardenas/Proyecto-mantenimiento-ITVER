<script setup lang="ts">
import { ref } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits<{ (e: 'registered'): void }>()
const authStore = useAuthStore()
const toast = useToast()
const formData = ref({ fullName: '', email: '', password: '', confirmPassword: '' })
const errors = ref<Record<string, string>>({})
const loading = ref(false)

function validate() {
  const e: Record<string, string> = {}
  if (formData.value.fullName.trim().length < 2) e.fullName = 'Ingresa tu nombre completo'
  if (!formData.value.email.trim()) e.email = 'El correo electrónico es obligatorio'
  else if (!/^\S+@\S+\.\S+$/.test(formData.value.email.trim())) e.email = 'Ingresa un correo electrónico válido'
  if (!formData.value.password) e.password = 'La contraseña es obligatoria'
  else if (formData.value.password.length < 8) e.password = 'Usa al menos 8 caracteres'
  if (formData.value.confirmPassword !== formData.value.password) e.confirmPassword = 'Las contraseñas no coinciden'
  errors.value = e
  return !Object.keys(e).length
}

async function onSubmit() {
  if (!validate()) return
  loading.value = true
  try {
    await authStore.signup({
      fullName: formData.value.fullName.trim(),
      email: formData.value.email.trim(),
      password: formData.value.password,
    })
    toast.add({
      severity: 'success',
      summary: 'Cuenta creada',
      detail: 'Ya puedes iniciar sesión con tu correo y contraseña.',
      life: 4000,
    })
    emit('registered')
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'No se pudo crear la cuenta',
      detail: error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      life: 4500,
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="auth-form">
    <div class="auth-mobile-brand">
      <span class="brand-mark"><i class="fa-solid fa-screwdriver-wrench" aria-hidden="true"></i></span>SGM-ITVER
    </div>
    <div class="auth-form-header">
      <h2>Crear cuenta de técnico</h2>
      <p>Regístrate para dar seguimiento a los tickets que te sean asignados.</p>
    </div>
    <form class="flex flex-column" @submit.prevent="onSubmit">
      <div>
        <label for="register-name">Nombre completo</label>
        <InputText id="register-name" v-model="formData.fullName" autocomplete="name" class="w-full" placeholder="Nombre y apellidos" :aria-invalid="!!errors.fullName" />
        <span v-if="errors.fullName" class="field-error" role="alert">{{ errors.fullName }}</span>
      </div>
      <div>
        <label for="register-email">Correo electrónico</label>
        <InputText id="register-email" v-model="formData.email" type="email" autocomplete="email" class="w-full" placeholder="tecnico@itver.edu.mx" :aria-invalid="!!errors.email" />
        <span v-if="errors.email" class="field-error" role="alert">{{ errors.email }}</span>
      </div>
      <div>
        <label for="register-password">Contraseña</label>
        <Password inputId="register-password" v-model="formData.password" autocomplete="new-password" class="w-full" placeholder="Mínimo 8 caracteres" :toggleMask="true" :feedback="false" :aria-invalid="!!errors.password" />
        <span v-if="errors.password" class="field-error" role="alert">{{ errors.password }}</span>
      </div>
      <div>
        <label for="register-password-confirm">Confirmar contraseña</label>
        <Password inputId="register-password-confirm" v-model="formData.confirmPassword" autocomplete="new-password" class="w-full" placeholder="Repite tu contraseña" :toggleMask="true" :feedback="false" :aria-invalid="!!errors.confirmPassword" />
        <span v-if="errors.confirmPassword" class="field-error" role="alert">{{ errors.confirmPassword }}</span>
      </div>
      <Button :label="loading ? 'Creando cuenta…' : 'Crear cuenta'" type="submit" severity="primary" :loading="loading" />
      <p class="auth-switch">¿Ya tienes una cuenta? <RouterLink to="/login">Iniciar sesión</RouterLink></p>
    </form>
  </section>
</template>
