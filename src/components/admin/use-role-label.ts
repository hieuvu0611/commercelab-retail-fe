import { roleLabel } from '@/configs/roles'
import { useI18n, type MessageKey } from '@/i18n'
import { en } from '@/i18n/dictionaries/en'

const isMessageKey = (key: string): key is MessageKey => key in en

export function useRoleLabel(): (role: string) => string {
  const { t } = useI18n()
  return (role) => {
    const key = `role.${role}`
    return isMessageKey(key) ? t(key) : roleLabel(role)
  }
}
