<script lang="ts" setup>
const props = defineProps<{
  title: string
  description?: string
  class?: string
  href: string
}>()
</script>

<template>
  <v-card
    :href="props.href"
    :class="props.class"
    variant="outlined"
  >
    <v-card-tTitle>{{ props.title }}</v-card-tTitle>
    <v-card-subtitle v-if="props.description">{{ props.description }}</v-card-subtitle>
    <v-card-text>
      <slot />
    </v-card-text>
  </v-card>
</template>
