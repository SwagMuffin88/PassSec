<script setup lang="ts">
import { ref } from 'vue'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const emailAddress = ref('')
const password = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)
const signedInEmail = ref('')

async function logIn() {
  if (isSubmitting.value) return

  errorMessage.value = ''
  isSubmitting.value = true
  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, '')}/authentication/`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ EmailAddress: emailAddress.value, Password: password.value }),
    })
    const result = await response.json().catch(() => null)

    if (!response.ok || typeof result?.user?.emailAddress !== 'string') {
      errorMessage.value = result?.error || 'Could not log in. Please try again.'
      return
    }

    password.value = ''
    signedInEmail.value = result.user.emailAddress
  } catch {
    errorMessage.value = 'Could not connect to the server. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <h1>Log in</h1>
  <template v-if="signedInEmail">
    <p role="status">Signed in as {{ signedInEmail }}.</p>
    <a href="/accounts">View saved accounts</a>
  </template>
  <form v-else @submit.prevent="logIn">
    <label for="email">Email address</label>
    <input
      id="email"
      v-model.trim="emailAddress"
      name="emailAddress"
      type="email"
      autocomplete="username"
      maxlength="255"
      required
    >

    <label for="password">Password</label>
    <input
      id="password"
      v-model="password"
      name="password"
      type="password"
      autocomplete="current-password"
      required
    >

    <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>
    <button class="button" type="submit" :disabled="isSubmitting">
      {{ isSubmitting ? 'Logging in...' : 'Log in' }}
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
