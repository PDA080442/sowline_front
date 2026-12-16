<template>
  <div class="auth-layout" :class="{ 'auth-layout--no-scroll': noScroll }">
    <SkipToContentLink />
    <aside class="auth-layout__panel" aria-hidden="true">
      <img class="auth-layout__forest" :src="forestBackground" alt="" />
      <div class="auth-layout__panel-copy">
        <img class="auth-layout__mark" :src="logo" alt="" />
        <p>Sowline</p>
        <h2>Импорт бэклога в Jira без сюрпризов.</h2>
      </div>
    </aside>
    <main id="main-content" class="auth-layout__content" tabindex="-1" aria-label="Форма авторизации">
      <div class="auth-layout__form">
        <slot />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import forestBackground from '@/assets/auth/forest-background.png'
import logo from '@/assets/logo/logo-primary.png'
import SkipToContentLink from '@/components/common/SkipToContentLink.vue'

defineProps<{
  showHeaderLogo?: boolean
  noScroll?: boolean
}>()
</script>

<style scoped>
.auth-layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.9fr) minmax(320px, 1.1fr);
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--sl-bg);
}

.auth-layout__panel {
  position: relative;
  overflow: hidden;
  background: #14532d;
  color: #f0fdf4;
}

.auth-layout__forest {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.45;
}

.auth-layout__panel-copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 100%;
  padding: 40px;
}

.auth-layout__mark {
  width: 72px;
  height: auto;
  margin-bottom: 16px;
  background: #fff;
  border-radius: 12px;
  padding: 6px;
}

.auth-layout__panel-copy p {
  margin: 0;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.auth-layout__panel-copy h2 {
  max-width: 16ch;
  margin: 8px 0 0;
  color: #f0fdf4;
  font-size: 2rem;
}

.auth-layout__content {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 24px;
}

.auth-layout__form {
  width: min(440px, 100%);
}

@media (max-width: 800px) {
  .auth-layout {
    grid-template-columns: 1fr;
  }

  .auth-layout__panel {
    display: none;
  }
}
</style>
