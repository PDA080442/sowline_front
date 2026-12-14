<template>
  <v-dialog
    :model-value="modelValue"
    max-width="720"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="template-help">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="template-help__close"
        @click="emit('update:modelValue', false)"
      />
      <v-card-text class="pa-8">
        <h2 class="template-help__title">Как устроен конструктор</h2>
        <p>
          Шаблон описывает, как строки источника становятся задачами Jira. Сохранение пишет правила
          в черновик и не требует идеальной валидации.
        </p>
        <ul>
          <li>
            Выберите подключение Jira и источник. Подсказки полей берутся из синхронизированных
            метаданных проекта.
          </li>
          <li>
            Правило — это тип задачи. Дочернее правило ссылается на родителя через parent и колонки
            ключа.
          </li>
          <li>
            Поле можно заполнить колонкой, константой, склейкой, словарём, lookup или цепочкой
            преобразований.
          </li>
          <li>
            Проверка показывает ошибки до dry-run. Редактор отправляет черновик на ревью, владелец
            или администратор публикует версию.
          </li>
        </ul>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<style scoped>
.template-help {
  position: relative;
}
.template-help__close {
  position: absolute;
  top: 12px;
  right: 12px;
}
.template-help__title {
  margin: 0 0 8px;
  color: #1c1917;
}
.template-help p,
.template-help li {
  color: #44403c;
  line-height: 1.5;
}
</style>
