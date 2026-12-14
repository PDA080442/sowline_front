<template>
  <div class="rules-editor">
    <div class="rules-editor__toolbar">
      <h2 id="rules-editor-title">Правила и связи</h2>
      <v-btn
        v-if="editable"
        color="primary"
        variant="tonal"
        class="text-none"
        prepend-icon="mdi-plus"
        @click="addRule"
      >
        Правило
      </v-btn>
    </div>

    <p v-if="rules.length === 0" class="rules-editor__empty">
      Правил пока нет. Добавьте тип задачи и сопоставьте поля.
    </p>

    <article v-for="(rule, index) in rules" :key="rule.clientKey" class="rules-editor__card">
      <div class="rules-editor__card-head">
        <h3>Правило {{ index + 1 }}</h3>
        <v-btn
          v-if="editable"
          icon="mdi-delete-outline"
          variant="text"
          size="small"
          :aria-label="`Удалить правило ${rule.name || index + 1}`"
          @click="rules.splice(index, 1)"
        />
      </div>

      <div class="rules-editor__grid">
        <v-text-field
          v-model="rule.name"
          label="Название"
          variant="outlined"
          density="comfortable"
          hide-details="auto"
          :disabled="!editable"
          :error-messages="errors[`rules.${index}.name`]"
        />
        <v-select
          v-model="rule.issueTypeId"
          label="Тип задачи"
          :items="issueTypes"
          item-title="name"
          item-value="jira_id"
          variant="outlined"
          density="comfortable"
          hide-details="auto"
          :disabled="!editable"
          :error-messages="errors[`rules.${index}.issueTypeId`]"
          @update:model-value="syncIssueType(rule)"
        />
        <v-select
          v-model="rule.parentClientKey"
          label="Родитель"
          :items="parentOptions(rule.clientKey)"
          item-title="title"
          item-value="value"
          variant="outlined"
          density="comfortable"
          hide-details="auto"
          clearable
          :disabled="!editable"
          :error-messages="errors[`rules.${index}.parentClientKey`]"
        />
        <v-text-field
          v-model="rule.keyColumn"
          label="Колонка ключа"
          variant="outlined"
          density="comfortable"
          hide-details
          :disabled="!editable"
        />
        <v-text-field
          v-model="rule.parentColumn"
          label="Колонка родителя"
          variant="outlined"
          density="comfortable"
          hide-details
          :disabled="!editable"
        />
        <v-select
          v-model="rule.filterMode"
          label="Какие строки"
          :items="filterModes"
          item-title="title"
          item-value="value"
          variant="outlined"
          density="comfortable"
          hide-details
          :disabled="!editable"
        />
        <template v-if="rule.filterMode === 'equals'">
          <v-combobox
            v-model="rule.filterColumn"
            label="Колонка фильтра"
            :items="columns"
            variant="outlined"
            density="comfortable"
            hide-details="auto"
            :disabled="!editable"
            :error-messages="errors[`rules.${index}.filterColumn`]"
          />
          <v-text-field
            v-model="rule.filterEquals"
            label="Равно"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
        </template>
      </div>

      <div class="rules-editor__mappings">
        <div class="rules-editor__toolbar">
          <h4>Поля Jira</h4>
          <v-btn
            v-if="editable"
            size="small"
            variant="text"
            class="text-none"
            prepend-icon="mdi-plus"
            @click="rule.mappings.push(emptyMapping())"
          >
            Поле
          </v-btn>
        </div>
        <p v-if="fieldsFor(rule).required.length" class="rules-editor__hint">
          Обязательные:
          {{
            fieldsFor(rule)
              .required.map((field) => field.name)
              .join(', ')
          }}
        </p>
        <div
          v-for="(mapping, mappingIndex) in rule.mappings"
          :key="`${rule.clientKey}-${mappingIndex}`"
          class="rules-editor__mapping"
        >
          <v-select
            v-model="mapping.jiraFieldKey"
            label="Поле"
            :items="fieldsFor(rule).all"
            item-title="name"
            item-value="key"
            variant="outlined"
            density="comfortable"
            hide-details="auto"
            :disabled="!editable"
            :error-messages="errors[`rules.${index}.mappings.${mappingIndex}.field`]"
            @update:model-value="syncFieldName(rule, mapping)"
          />
          <v-select
            v-model="mapping.sourceKind"
            label="Источник значения"
            :items="MAPPING_SOURCE_KINDS"
            item-title="title"
            item-value="value"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-combobox
            v-if="needsColumn(mapping.sourceKind)"
            v-model="mapping.column"
            label="Колонка"
            :items="columns"
            variant="outlined"
            density="comfortable"
            hide-details="auto"
            :disabled="!editable"
            :error-messages="errors[`rules.${index}.mappings.${mappingIndex}.config`]"
          />
          <v-text-field
            v-if="needsValue(mapping.sourceKind)"
            v-model="mapping.value"
            label="Значение"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-text-field
            v-if="needsColumns(mapping.sourceKind)"
            v-model="mapping.columnsText"
            label="Колонки через запятую"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-text-field
            v-if="mapping.sourceKind === 'concat'"
            v-model="mapping.separator"
            label="Разделитель"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-textarea
            v-if="needsPairs(mapping.sourceKind)"
            v-model="mapping.pairsText"
            label="Соответствия, по строке key=value"
            variant="outlined"
            rows="3"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-text-field
            v-if="mapping.sourceKind === 'lookup'"
            v-model="mapping.lookupTableId"
            label="ID lookup-таблицы (необязательно)"
            variant="outlined"
            density="comfortable"
            hide-details
            :disabled="!editable"
          />
          <v-textarea
            v-if="mapping.sourceKind === 'pipeline'"
            v-model="mapping.pipelineText"
            label="Pipeline JSON"
            variant="outlined"
            rows="4"
            density="comfortable"
            hide-details="auto"
            :disabled="!editable"
            :error-messages="errors[`rules.${index}.mappings.${mappingIndex}.config`]"
          />
          <v-btn
            v-if="editable"
            icon="mdi-close"
            variant="text"
            size="small"
            :aria-label="`Удалить поле ${mapping.jiraFieldKey || mappingIndex + 1}`"
            @click="rule.mappings.splice(mappingIndex, 1)"
          />
        </div>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import {
  MAPPING_SOURCE_KINDS,
  emptyMapping,
  emptyRule,
  type MappingDraft,
  type RuleDraft,
} from '@/models/templates'
import type { FieldHint, IssueTypeFieldHints, MappingSourceKind } from '@/types'

const rules = defineModel<RuleDraft[]>('rules', { required: true })

const props = defineProps<{
  issueTypes: IssueTypeFieldHints[]
  columns: string[]
  editable: boolean
  errors: Record<string, string>
}>()

const filterModes = [
  { title: 'Все строки', value: 'all' },
  { title: 'Колонка равна значению', value: 'equals' },
]

const addRule = () => {
  rules.value = [...rules.value, emptyRule()]
}

const parentOptions = (clientKey: string) => [
  { title: 'Без родителя', value: '' },
  ...rules.value
    .filter((rule) => rule.clientKey !== clientKey)
    .map((rule) => ({
      title: rule.name || rule.issueTypeName || 'Правило',
      value: rule.clientKey,
    })),
]

const fieldsFor = (rule: RuleDraft) => {
  const issue = props.issueTypes.find((item) => item.jira_id === rule.issueTypeId)
  const required = issue?.required_fields ?? []
  const optional = issue?.optional_fields ?? []
  return { required, optional, all: [...required, ...optional] }
}

const syncIssueType = (rule: RuleDraft) => {
  rule.issueTypeName =
    props.issueTypes.find((item) => item.jira_id === rule.issueTypeId)?.name ?? ''
}

const syncFieldName = (rule: RuleDraft, mapping: MappingDraft) => {
  mapping.jiraFieldName =
    fieldsFor(rule).all.find((field: FieldHint) => field.key === mapping.jiraFieldKey)?.name ?? ''
}

const needsColumn = (kind: MappingSourceKind) =>
  ['column', 'default', 'enum_mapping', 'lookup'].includes(kind)
const needsValue = (kind: MappingSourceKind) => kind === 'constant' || kind === 'default'
const needsColumns = (kind: MappingSourceKind) => kind === 'concat' || kind === 'fallback'
const needsPairs = (kind: MappingSourceKind) => kind === 'enum_mapping' || kind === 'lookup'
</script>

<style scoped>
.rules-editor__toolbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.rules-editor__toolbar h2,
.rules-editor__toolbar h4,
.rules-editor__card-head h3 {
  margin: 0;
  color: #1c1917;
}

.rules-editor__empty,
.rules-editor__hint {
  color: #78716c;
}

.rules-editor__card {
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}

.rules-editor__card-head,
.rules-editor__mapping {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.rules-editor__card-head {
  justify-content: space-between;
  margin-bottom: 12px;
}

.rules-editor__grid,
.rules-editor__mapping {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.rules-editor__mapping {
  grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
  margin-bottom: 12px;
  padding-top: 12px;
  border-top: 1px solid #f5f5f4;
}

.rules-editor__mappings {
  margin-top: 16px;
}

@media (max-width: 800px) {
  .rules-editor__grid,
  .rules-editor__mapping {
    grid-template-columns: 1fr;
  }
}
</style>
