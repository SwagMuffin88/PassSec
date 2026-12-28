<script setup lang="ts">
import RegisterPage from './RegisterPage.vue'

const isRegisterPage = window.location.pathname.replace(/\/$/, '') === '/register'
</script>

<template>
  <main>
    <RegisterPage v-if="isRegisterPage" />
    <template v-else>
      <h1>PassSec</h1>
      <a class="button" href="/register">Register</a>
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
</style>
