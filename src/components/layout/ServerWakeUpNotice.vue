<script setup lang="ts">
// -----------------------------------------------------------------------------
// Imports
// -----------------------------------------------------------------------------
import { computed } from 'vue'
import { useNow } from '@vueuse/core'
import ProgressBar from 'primevue/progressbar'
import { serverWakingSince } from '@/services/serverWakeUp'

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------
// A cold start usually takes 15–25 seconds; past this the wait is unusual.
const EXPECTED_WAKE_SECONDS = 25
const UNUSUAL_WAIT_SECONDS = 45

// -----------------------------------------------------------------------------
// Derived state
// -----------------------------------------------------------------------------
const now = useNow({ interval: 1000 })

const elapsedSeconds = computed(() => {
  if (serverWakingSince.value === null) return 0
  return Math.max(0, Math.round((now.value.getTime() - serverWakingSince.value) / 1000))
})

// The bar eases towards 95% so it never claims to be done before the server is.
const progress = computed(() => Math.min(95, Math.round((elapsedSeconds.value / EXPECTED_WAKE_SECONDS) * 95)))
const unusuallySlow = computed(() => elapsedSeconds.value >= UNUSUAL_WAIT_SECONDS)
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="-translate-y-3 opacity-0"
    leave-active-class="transition duration-150 ease-in"
    leave-to-class="-translate-y-3 opacity-0"
  >
    <aside
      v-if="serverWakingSince !== null"
      class="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-1200 mx-auto flex max-w-md items-start gap-4 rounded-2xl border border-(--color-border) bg-(--color-surface-card) p-4 shadow-xl sm:top-4"
      role="status"
      aria-live="polite"
    >
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary" aria-hidden="true">
        <i class="pi pi-spin pi-spinner text-lg" />
      </span>

      <!-- Section: Explanation -->
      <div class="grid min-w-0 flex-1 gap-2">
        <div>
          <strong class="block text-sm">Stiamo risvegliando il server</strong>
          <p class="mt-1 text-xs leading-relaxed text-(--color-text-muted)">
            Quando nessuno usa l'app il server va in pausa per risparmiare risorse. Il primo accesso richiede
            circa 20–30 secondi, poi tutto torna veloce.
          </p>
        </div>

        <!-- Section: Progress -->
        <ProgressBar :value="progress" :show-value="false" class="h-1.5!" aria-hidden="true" />
        <small class="text-xs text-(--color-text-subtle)">
          <template v-if="unusuallySlow">Ci sta mettendo più del solito: controlla la connessione.</template>
          <template v-else>In attesa da {{ elapsedSeconds }} s</template>
        </small>
      </div>
    </aside>
  </Transition>
</template>
