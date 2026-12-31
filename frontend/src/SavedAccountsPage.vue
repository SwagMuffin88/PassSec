<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { requestEntries, type SavedAccount } from './accounts'
import AccountDetailsDialog from './AccountDetailsDialog.vue'

const accounts = ref<SavedAccount[]>([])
const selectedAccountId = ref<string | null>(null)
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

function accountLabel(account: SavedAccount) {
  return [account.webAddress, account.userName || account.email].filter(Boolean).join(' — ') || account.id
}
</script>

<template>
  <p v-if="loading" role="status">Loading...</p>
  <p v-else-if="errorMessage" role="alert">{{ errorMessage }} <a href="/login">Log in</a></p>
  <section v-else>
    <h1>Saved accounts</h1>
    <ul v-if="accounts.length">
      <li v-for="account in accounts" :key="account.id">
        <span>{{ accountLabel(account) }}</span>
        <button
          class="button"
          type="button"
          aria-haspopup="dialog"
          :aria-label="`View details for ${accountLabel(account)}`"
          @click="selectedAccountId = account.id"
        >View details</button>
      </li>
    </ul>
    <p v-else>No saved accounts.</p>
  </section>
  <AccountDetailsDialog
    v-if="selectedAccountId"
    :key="selectedAccountId"
    :account-id="selectedAccountId"
    @close="selectedAccountId = null"
  />
</template>

<style scoped>
ul {
  list-style: none;
  padding: 0;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #ddd;
  overflow-wrap: anywhere;
}

li button {
  flex-shrink: 0;
}
</style>
