<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { requestEntries, type SavedAccount } from './accounts'

const props = defineProps<{ accountId: string }>()
const path = `/${encodeURIComponent(props.accountId)}`
const account = ref<SavedAccount | null>(null)
const editing = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const saved = ref(false)
const draft = reactive({ webAddress: '', userName: '', email: '', securityLevelId: '', password: '' })

onMounted(async () => {
  try {
    account.value = await requestEntries<SavedAccount>(path)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not load the account.'
  }
})

function startEditing() {
  if (!account.value) return
  const { webAddress, userName, email, securityLevelId } = account.value
  Object.assign(draft, { webAddress: webAddress ?? '', userName: userName ?? '', email: email ?? '', securityLevelId, password: '' })
  saved.value = false
  editing.value = true
}

function closeEditor() {
  draft.password = ''
  errorMessage.value = ''
  editing.value = false
}

const changes = computed(() => {
  const result: Partial<Omit<SavedAccount, 'id'>> & { password?: string } = {}
  if (!account.value) return result
  for (const key of ['webAddress', 'userName', 'email'] as const) {
    if (draft[key] !== (account.value[key] ?? '')) result[key] = draft[key] || null
  }
  if (draft.securityLevelId !== account.value.securityLevelId) result.securityLevelId = draft.securityLevelId
  if (draft.password) result.password = draft.password
  return result
})

const hasChanges = computed(() => Object.keys(changes.value).length > 0)

async function saveChanges() {
  if (saving.value || !hasChanges.value || !window.confirm('Save changes to this account?')) return

  saving.value = true
  errorMessage.value = ''
  try {
    account.value = await requestEntries<SavedAccount>(path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes.value),
    })
    closeEditor()
    saved.value = true
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not save your changes.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <h1>{{ editing ? 'Modify account' : 'Account details' }}</h1>
  <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
  <p v-if="saved" role="status">Changes saved.</p>

  <form v-if="editing" @submit.prevent="saveChanges">
    <fieldset :disabled="saving">
      <p><label>Web address <input v-model="draft.webAddress" maxlength="2048"></label></p>
      <p><label>Username <input v-model="draft.userName" maxlength="255"></label></p>
      <p><label>Email <input v-model="draft.email" maxlength="255"></label></p>
      <p><label>Security level ID <input v-model.trim="draft.securityLevelId" required></label></p>
      <p><label>New password (optional) <input v-model="draft.password" type="password" autocomplete="new-password"></label></p>
      <button type="submit" :disabled="!hasChanges">{{ saving ? 'Saving...' : 'Save changes' }}</button>
      <button type="button" @click="closeEditor">Cancel</button>
    </fieldset>
  </form>
  <template v-else-if="account">
    <dl>
      <dt>Web address</dt><dd>{{ account.webAddress || '—' }}</dd>
      <dt>Username</dt><dd>{{ account.userName || '—' }}</dd>
      <dt>Email</dt><dd>{{ account.email || '—' }}</dd>
      <dt>Security level ID</dt><dd>{{ account.securityLevelId }}</dd>
    </dl>
    <button type="button" @click="startEditing">Modify account</button>
  </template>
  <p v-else-if="!errorMessage" role="status">Loading account...</p>
  <p><a href="/accounts">Back to saved accounts</a></p>
</template>
