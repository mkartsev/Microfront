<script setup lang="ts">
import { currentRemote, currentRemoteSubpath, remotes } from 'core/remotes'
import { useAppStore } from '@/stores/app.store'
import RemoteCard from '@/components/RemoteCard.vue'
import RemoteMount from '@/components/RemoteMount.vue'

const { showSuccess, showError, showWarning, showInfo, showSnackbar } = useAppStore()
</script>

<template>
  <v-main class="bg-background">
    <v-container v-if="!currentRemote" fluid class="d-flex flex-column h-100">
      <v-sheet class="pa-5 bg-surface rounded-lg h-100">

        <h2 class="text-display-small mb-6">Выберите систему для перехода:</h2>

        <v-row class="align-start mb-4">
          <v-col v-for="remote in remotes" :key="remote.id" cols="12" sm="6" md="4" lg="3" xl="2">
            <RemoteCard
              :to="remote.path"
              :title="remote.name"
              image="https://placehold.co/300x200"
            />
          </v-col>
        </v-row>

        <v-card class="mb-4">
          <v-card-title>Снэкбар</v-card-title>
          <v-card-text class="mb-4">
            <div class="d-flex ga-2 align-center">
              <v-btn color="success" @click="showSuccess('Удачно')">Удачно</v-btn>
              <v-btn color="error" @click="showError('Ошибка')">Ошибка</v-btn>
              <v-btn color="warning" @click="showWarning('Предупреждение')">Предупреждение</v-btn>
              <v-btn color="info" @click="showInfo('Инфо')">Инфо</v-btn>
              <v-btn
                color="secondary"
                @click="
                  showSnackbar('Ололо!', {
                    color: 'secondary',
                    icon: { name: 'info-circle', color: 'onInfo' },
                    action: () => console.log('ололо'),
                    actionText: 'Ололо!'
                  })"
              >
                Ололо!
              </v-btn>
            </div>
          </v-card-text>
          <v-card-text class="mb-4">
            <p class="mb-2">Добавить кнопку и действия по ней можно используя <b>action</b> и <b>actionText</b> в атрибутах вызова</p>
<pre class="mb-4"><code>showSnackbar(message, {
  color: 'secondary',
  icon: { name: 'info-circle', color: 'onInfo' },
  action: () => console.log(message),
  actionText: 'message'
})</code></pre>

            <v-btn
              color="secondary"
              @click="
                showSnackbar('Ололо!', {
                  color: 'secondary',
                  icon: { name: 'info-circle', color: 'onInfo' },
                  action: () => console.log('Ололо!'),
                  actionText: 'Ололо!'
                })"
            >
              Ололо!
            </v-btn>
          </v-card-text>
        </v-card>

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

<style scoped>
pre {
  padding: 1rem;
  font-family: 'Consolas';
  border-left: 4px solid rgba(var(--v-border-color), var(--v-border-opacity));
  background: var(--v-theme-surface);
  overflow-x: auto;
}
</style>