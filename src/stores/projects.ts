import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api'
import type { Project } from '@/types'

export const useProjectsStore = defineStore('projects', () => {
  const projects = ref<Project[]>([])
  const loading = ref(false)
  const error = ref('')
  const loaded = ref(false)
  const categories = computed(() => [...new Set(projects.value.map((project) => project.category).filter(Boolean))].sort())

  async function load(force = false) {
    if (loaded.value && !force) return
    loading.value = true
    error.value = ''
    try {
      projects.value = await api.getProjects()
      loaded.value = true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '项目加载失败'
      throw cause
    } finally {
      loading.value = false
    }
  }

  function replace(project: Project) {
    const index = projects.value.findIndex((item) => item.id === project.id)
    if (index === -1) projects.value.push(project)
    else projects.value[index] = project
  }

  function remove(id: number) {
    projects.value = projects.value.filter((project) => project.id !== id)
  }

  return { projects, loading, error, loaded, categories, load, replace, remove }
})
