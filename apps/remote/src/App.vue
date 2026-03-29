<script setup lang="ts">
defineOptions({ name: 'Remote' })
</script>

<template>
  <v-toolbar density="compact">
    <v-tabs color="primary">
      <v-tab :to="{ path: '/' }">Home</v-tab>
      <v-tab :to="{ path: '/example' }">Example</v-tab>
    </v-tabs>
  </v-toolbar>

  <RouterView />
</template>
