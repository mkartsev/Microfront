<script lang="ts" setup>
const props = defineProps<{
  title: string
  description?: string
  class?: string
  href: string
}>()
</script>

<template>
  <VCard
    :href="props.href"
    :class="props.class"
    variant="outlined"
  >
    <VCardTitle>{{ props.title }}</VCardTitle>
    <VCardSubtitle v-if="props.description">{{ props.description }}</VCardSubtitle>
    <VCardText>
      <slot />
    </VCardText>
  </VCard>
</template>
