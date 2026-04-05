<script setup lang="ts">
defineOptions({ name: 'Host' })

import { RouterView } from 'vue-router'
import BaseLayout from '@/layout/BaseLayout.vue'
</script>

<template>
  <BaseLayout>
    <RouterView />
  </BaseLayout>
</template>
