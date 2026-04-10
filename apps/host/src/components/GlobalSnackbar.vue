<script lang="ts" setup>
import type { SnackbarQueueMessage } from 'vuetify'
import { storeToRefs } from 'pinia'
import { useAppStore } from '@/stores/app.store'

const { snackbarMessages } = storeToRefs(useAppStore())

/** action / actionText передаются из стора поверх типа очереди Vuetify. */
function extras(item: SnackbarQueueMessage) {
  return typeof item === 'string'
    ? null
    : (item as SnackbarQueueMessage & { action?: (() => void) | null, actionText?: string })
}

function onAction(item: SnackbarQueueMessage, close: () => void) {
  extras(item)?.action?.()
  close()
}

function onToneColor(item: SnackbarQueueMessage) {
  return typeof item !== 'string' && item.color ? `on-${item.color}` : undefined
}
</script>

<template>
  <v-snackbar-queue
    v-model="snackbarMessages"
    :total-visible="5"
    variant="elevated"
    display-strategy="hold"
    closable
    transition="slide-y-reverse-transition"
    location="top right"
    class="mb-10"
  >
    <template #text="{ item }">
      <span style="white-space: pre-line">{{ typeof item === 'string' ? item : (item.text ?? '') }}</span>
    </template>

    <template #actions="{ item, props: closeProps }">
      <v-btn
        v-if="extras(item)?.action"
        variant="text"
        :color="onToneColor(item)"
        @click="onAction(item, closeProps.onClick)"
      >
        {{ extras(item)?.actionText || 'OK' }}
      </v-btn>
      <v-btn
        v-bind="closeProps"
        density="comfortable"
        size="36"
        rounded="pill"
        variant="text"
        aria-label="Закрыть"
      >
        <v-icon icon="tabler:x" size="16" />
      </v-btn>
    </template>
  </v-snackbar-queue>
</template>
