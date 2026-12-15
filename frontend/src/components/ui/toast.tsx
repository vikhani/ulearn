import { Toaster as Sonner, type ToasterProps } from 'sonner'

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast glass [--normal-bg:var(--glass-bg)] [--normal-border:var(--glass-border)] [--normal-text:var(--text-h)] [--normal-bg-hover:var(--glass-bg)] [--normal-border-hover:var(--glass-border)]',
          description: 'text-muted-foreground',
          actionButton: 'bg-primary text-primary-foreground',
          cancelButton: 'bg-muted text-muted-foreground',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
