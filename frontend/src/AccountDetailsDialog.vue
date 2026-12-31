<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { requestEntries, type SavedAccount } from './accounts'

interface AccountDetails extends SavedAccount {
  password: string
  createdAt: string
  changedAt: string
}

const props = defineProps<{ accountId: string }>()
defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const account = ref<AccountDetails | null>(null)
const showPassword = ref(false)
const errorMessage = ref('')
const request = new AbortController()

onMounted(async () => {
  dialog.value?.showModal()
  try {
    account.value = await requestEntries<AccountDetails>(`/${encodeURIComponent(props.accountId)}`, {
      signal: request.signal,
    })
  } catch (error) {
    if (!request.signal.aborted) {
      errorMessage.value = error instanceof Error ? error.message : 'Could not load account details.'
    }
  }
})

onUnmounted(() => request.abort())
</script>

<template>
  <dialog ref="dialog" aria-labelledby="account-details-title" @close="$emit('close')">
    <h2 id="account-details-title">Account details</h2>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <dl v-else-if="account">
      <dt>Web address</dt><dd>{{ account.webAddress || '—' }}</dd>
      <dt>Username</dt><dd>{{ account.userName || '—' }}</dd>
      <dt>Email</dt><dd>{{ account.email || '—' }}</dd>
      <dt>Password</dt>
      <dd>
        <span class="password">{{ showPassword ? account.password : '••••••••' }}</span>
        <button type="button" @click="showPassword = !showPassword">
          {{ showPassword ? 'Hide password' : 'Show password' }}
        </button>
      </dd>
      <dt>Security level ID</dt><dd>{{ account.securityLevelId }}</dd>
      <dt>Created</dt><dd>{{ new Date(account.createdAt).toLocaleString() }}</dd>
      <dt>Last updated</dt><dd>{{ new Date(account.changedAt).toLocaleString() }}</dd>
    </dl>
    <p v-else role="status">Loading account details...</p>
    <form method="dialog">
      <button class="button" autofocus>Close</button>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  box-sizing: border-box;
  width: min(380px, calc(100% - 32px));
  padding: 20px;
  border: 1px solid #999;
  border-radius: 6px;
  color: inherit;
}

dialog::backdrop {
  background: rgb(0 0 0 / 40%);
}

h2 {
  margin-top: 0;
}

dt {
  font-weight: bold;
}

dd {
  margin: 4px 0 12px;
  overflow-wrap: anywhere;
}

.password {
  margin-right: 8px;
  white-space: pre-wrap;
}
</style>
