<script setup lang="ts">
import { currentRemote, currentRemoteSubpath, remotes } from 'core/remotes'
import RemoteCard from '@/components/RemoteCard.vue'
import RemoteMount from '@/components/RemoteMount.vue'
</script>

<template>
  <v-main class="bg-background">
    <v-container v-if="!currentRemote" fluid class="d-flex flex-column h-100">
      <v-sheet class="pa-5 bg-surface rounded-lg h-100">
        <h2 class="text-display-small mb-6">Выберите систему для перехода:</h2>
        <v-row class="align-start">
          <v-col v-for="remote in remotes" :key="remote.id" cols="3">
            <RemoteCard
              :to="remote.path"
              :title="remote.name"
              image="https://placehold.co/300x200"
            />
          </v-col>
        </v-row>
      </v-sheet>
    </v-container>

    <RemoteMount
      v-else
      :remote-id="currentRemote.id"
      :remote-base="currentRemote.path"
      :remote-subpath="currentRemoteSubpath"
    />
  </v-main>
</template>
