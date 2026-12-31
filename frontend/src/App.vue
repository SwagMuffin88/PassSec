<script setup lang="ts">
import SavedAccountsPage from './SavedAccountsPage.vue'
import AccountDetailPage from './AccountDetailPage.vue'
import LoginPage from './LoginPage.vue'
import RegisterPage from './RegisterPage.vue'

const path = window.location.pathname.replace(/\/$/, '')
const accountId = /^\/accounts\/([^/]+)$/.exec(path)?.[1]
const isRegisterPage = path === '/register'
const isLoginPage = path === '/login'
</script>

<template>
  <main>
    <RegisterPage v-if="isRegisterPage" />
    <LoginPage v-else-if="isLoginPage" />
    <SavedAccountsPage v-else-if="path === '/accounts'" />
    <AccountDetailPage v-else-if="accountId" :account-id="accountId" />
    <template v-else>
      <h1>PassSec</h1>
      <a class="button" href="/register">Register</a>
      <a class="button" href="/login">Log in</a>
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
