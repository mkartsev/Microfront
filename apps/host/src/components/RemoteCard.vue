<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string
    image?: string
    to?: string
  }>(),
  {
    image: 'https://placehold.co/300x200'
  }
)
</script>

<template>
  <v-card
    class="mx-auto"
    :to="props.to"
    :link="Boolean(props.to)"
  >
    <v-img
      class="align-end text-white"
      height="200"
      :src="props.image"
      cover
    >
    </v-img>
    <v-card-title>{{ props.title }}</v-card-title>
  </v-card>
</template>

<style scoped>
</style>
