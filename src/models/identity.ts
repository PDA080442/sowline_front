/** Display name from an email when the profile has no separate name field. */
export const displayNameFromEmail = (email: string): string => {
  const local = email.split('@')[0] ?? email
  const name = local
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
  return name || email
}

export const initialsFromName = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

export const identityFromEmail = (email: string | null | undefined) => {
  const name = email ? displayNameFromEmail(email) : 'Пользователь'
  return { name, initials: initialsFromName(name) }
}
