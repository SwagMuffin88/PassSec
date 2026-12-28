<script setup lang="ts">
import { ref } from 'vue'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const emailAddress = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)
const accountCreated = ref(false)

async function register() {
  if (isSubmitting.value) return

  errorMessage.value = ''
  if (password.value !== passwordConfirmation.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  isSubmitting.value = true
  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/users/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailAddress: emailAddress.value,
        password: password.value,
        passwordConfirmation: passwordConfirmation.value,
      }),
    })

    if (response.status !== 201) {
      const result = await response.json().catch(() => null)
      errorMessage.value = result?.error || 'Could not create your account. Please try again.'
      return
    }

    password.value = ''
    passwordConfirmation.value = ''
    accountCreated.value = true
  } catch {
    errorMessage.value = 'Could not connect to the server. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <h1>Register</h1>
  <p v-if="accountCreated" role="status">Your account was created.</p>
  <form v-else @submit.prevent="register">
    <label for="email">Email address</label>
    <input
      id="email"
      v-model.trim="emailAddress"
      name="emailAddress"
      type="email"
      autocomplete="email"
      maxlength="255"
      required
    >

    <label for="password">Password</label>
    <input
      id="password"
      v-model="password"
      name="password"
      type="password"
      autocomplete="new-password"
      required
    >

    <label for="password-confirmation">Confirm password</label>
    <input
      id="password-confirmation"
      v-model="passwordConfirmation"
      name="passwordConfirmation"
      type="password"
      autocomplete="new-password"
      required
    >

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    <button class="button" type="submit" :disabled="isSubmitting">
      {{ isSubmitting ? 'Registering...' : 'Register' }}
    </button>
  </form>
  <p><a href="/">Back to home</a></p>
</template>

<style scoped>
label {
  display: block;
  margin-bottom: 4px;
}

input {
  box-sizing: border-box;
  display: block;
  width: 100%;
  margin-bottom: 14px;
  padding: 8px;
  border: 1px solid #999;
  border-radius: 3px;
  font: inherit;
}

.error {
  color: #a32121;
}
</style>
