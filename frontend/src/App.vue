<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { apiUrl } from './api'
import LoginPage from './LoginPage.vue'
import RegisterPage from './RegisterPage.vue'
import SavedAccountsPage from './SavedAccountsPage.vue'

const path = window.location.pathname.replace(/\/$/, '')
const accountId = /^\/accounts\/([^/]+)$/.exec(path)?.[1]
const isRegisterPage = path === '/register'
const isLoginPage = path === '/login'
const signedIn = ref(false)

// A page restored from browser history may belong to an expired session.
function onPageShow(event: PageTransitionEvent) {
  if (event.persisted) window.location.reload()
}

onMounted(async () => {
  if (isRegisterPage) return
  window.addEventListener('pageshow', onPageShow)
  if (isLoginPage || path === '/accounts') return

  try {
    const response = await fetch(`${apiUrl}/authentication/`, {
      credentials: 'include',
      cache: 'no-store',
    })
    signedIn.value = response.ok && typeof (await response.json())?.id === 'string'
  } catch {
    signedIn.value = false
  }
})

onUnmounted(() => window.removeEventListener('pageshow', onPageShow))
</script>

<template>
  <main>
    <RegisterPage v-if="isRegisterPage" />
    <LoginPage v-else-if="isLoginPage" />
    <SavedAccountsPage v-else-if="path === '/accounts'" />
    <template v-else>
      <h1>PassSec</h1>
      <a class="button" href="/register">Register</a>
      <a class="button" href="/login">Log in</a>
      <p v-if="signedIn"><a href="/accounts">Saved accounts</a></p>
    </template>
  </main>
</template>

<style>
body {
  margin: 0;
  font-family: Arial, sans-serif;
  color: #222;
}

main {
  max-width: 380px;
  margin: 48px auto;
  padding: 0 16px;
}

.button {
  display: inline-block;
  padding: 8px 14px;
  border: 0;
  border-radius: 4px;
  background: #245c9e;
  color: white;
  font: inherit;
  text-decoration: none;
  cursor: pointer;
}

.button:disabled {
  opacity: 0.65;
  cursor: wait;
}

.button + .button {
  margin-left: 8px;
}
</style>
