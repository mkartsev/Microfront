<script setup lang="ts">
defineOptions({ name: 'Remote' })
</script>

<template>
  <v-toolbar density="compact" class="px-2">
    <v-tabs color="primary">
      <v-tab :to="{ path: '/' }">Домашняя</v-tab>
      <v-tab :to="{ path: '/articles' }">Статьи</v-tab>
    </v-tabs>
  </v-toolbar>

  <RouterView />
</template>
