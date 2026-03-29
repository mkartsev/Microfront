<script setup lang="ts">
import { ref } from 'vue'
import { useAppStore } from '@/stores/app.store'

const store = useAppStore()
const mockProbeLoading = ref(false)
const mockProbeResult = ref('')

async function probeRemoteMockApi() {
  mockProbeLoading.value = true
  mockProbeResult.value = ''
  try {
    const response = await fetch('/api/remote/health')
    const data = await response.json()
    mockProbeResult.value = JSON.stringify({ status: response.status, data }, null, 2)
  } catch (e) {
    mockProbeResult.value = e instanceof Error ? e.message : String(e)
  } finally {
    mockProbeLoading.value = false
  }
}
</script>

<template>
  <v-container fluid>
    <h2>Remote Home</h2>
    <p>This is home page inside remote router.</p>
    <p>Remote pinia counter: {{ store.counter }}</p>
    <div style="display: flex; gap: 8px">
      <button type="button" @click="store.decrement()">-</button>
      <button type="button" @click="store.increment()">+</button>
    </div>
    <div style="margin-top: 12px">
      <button type="button" :disabled="mockProbeLoading" @click="probeRemoteMockApi()">
        {{ mockProbeLoading ? 'Проверка...' : 'Проверить remote mock API' }}
      </button>
      <pre v-if="mockProbeResult" style="margin-top: 8px; white-space: pre-wrap">{{ mockProbeResult }}</pre>
    </div>
  </v-container>
</template>
