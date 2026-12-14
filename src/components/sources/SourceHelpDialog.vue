<template>
  <v-dialog
    :model-value="modelValue"
    max-width="720"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="source-help-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="source-help-dialog__close"
        @click="emit('update:modelValue', false)"
      />

      <v-card-text class="pa-8">
        <h2 class="source-help-dialog__title">Как добавить источник</h2>
        <p class="source-help-dialog__lead">
          Источник — это Excel, CSV или Google Sheets, из которых потом собирается шаблон импорта.
          Разбор идёт в фоне и не блокирует страницу.
        </p>

        <section>
          <h3>Файлы</h3>
          <ul>
            <li>Поддерживаются `.xlsx` и `.csv` до 10 МБ.</li>
            <li>
              Для CSV можно задать кодировку (UTF-8, UTF-8 с BOM, CP1251 и другие) и разделитель:
              запятая, точка с запятой, табуляция или вертикальная черта.
            </li>
            <li>
              Если кодировка определена неуверенно, на карточке источника появится предупреждение.
              Откройте источник и запустите разбор с нужной кодировкой.
            </li>
          </ul>
        </section>

        <section>
          <h3>Google Sheets</h3>
          <ul>
            <li>Вставьте ссылку на таблицу или её идентификатор.</li>
            <li>
              Таблица должна быть доступна сервисному аккаунту Sowline. После подключения сервис
              снимет структуру листов и превью строк.
            </li>
            <li>Кнопка «Обновить» запрашивает свежий снимок, не меняя прошлые.</li>
          </ul>
        </section>

        <section>
          <h3>История и пресеты</h3>
          <ul>
            <li>На странице источника видна история обновлений и снимки данных.</li>
            <li>
              Сравнение показывает, как изменились листы, колонки и число строк относительно
              предыдущего снимка.
            </li>
            <li>
              Пресет сохраняет кодировку, разделитель и строку заголовка, чтобы не настраивать их
              заново.
            </li>
          </ul>
        </section>

        <p class="source-help-dialog__note">
          Просматривать источники может любой участник workspace. Загружать, обновлять и удалять —
          редактор, администратор или владелец.
        </p>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<style scoped>
.source-help-dialog {
  position: relative;
}

.source-help-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.source-help-dialog__title {
  margin: 0 0 8px;
  font-size: 1.25rem;
  color: #1c1917;
}

.source-help-dialog__lead,
.source-help-dialog__note {
  color: #78716c;
  line-height: 1.5;
}

.source-help-dialog h3 {
  margin: 18px 0 8px;
  font-size: 1rem;
  color: #1c1917;
}

.source-help-dialog ul {
  margin: 0;
  padding-left: 18px;
  color: #44403c;
  line-height: 1.5;
}

.source-help-dialog li + li {
  margin-top: 6px;
}
</style>
