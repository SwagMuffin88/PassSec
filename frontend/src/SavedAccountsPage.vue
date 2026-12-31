<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { requestEntries, type SavedAccount } from './accounts'

const accounts = ref<SavedAccount[]>([])
const loading = ref(true)
const errorMessage = ref('')

onMounted(async () => {
  try {
    accounts.value = await requestEntries<SavedAccount[]>('/')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not load saved accounts.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <h1>Saved accounts</h1>
  <p v-if="loading" role="status">Loading accounts...</p>
  <p v-else-if="errorMessage" role="alert">{{ errorMessage }} <a href="/login">Log in</a></p>
  <ul v-else-if="accounts.length">
    <li v-for="account in accounts" :key="account.id">
      <a :href="`/accounts/${encodeURIComponent(account.id)}`">
        {{ [account.webAddress, account.userName || account.email].filter(Boolean).join(' — ') || account.id }}
      </a>
    </li>
  </ul>
  <p v-else>No saved accounts.</p>
</template>
