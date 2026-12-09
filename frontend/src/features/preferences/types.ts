export type Theme = 'LIGHT' | 'DARK' | 'SYSTEM'

export type DefaultCourseVisibility = 'PRIVATE' | 'SHARED'

export type Preferences = {
  theme: Theme
  defaultCourseVisibility: DefaultCourseVisibility
}
