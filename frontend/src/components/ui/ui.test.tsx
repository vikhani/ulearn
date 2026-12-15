import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button } from './button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu'
import { Input } from './input'
import { Label } from './label'
import { Progress } from './progress'
import { Toaster } from './toast'

describe('ui primitives', () => {
  it('renders buttons in each variant and as a child element', () => {
    render(
      <>
        <Button>Save</Button>
        <Button variant="outline" size="sm">
          Cancel
        </Button>
        <Button variant="destructive" size="icon" aria-label="Delete" />
        <Button asChild variant="link">
          <a href="/courses">Courses</a>
        </Button>
      </>,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Courses' })).toHaveAttribute(
      'href',
      '/courses',
    )
  })

  it('labels an input', () => {
    render(
      <>
        <Label htmlFor="playlist">Playlist URL</Label>
        <Input id="playlist" placeholder="https://" />
      </>,
    )

    expect(screen.getByLabelText('Playlist URL')).toHaveAttribute(
      'placeholder',
      'https://',
    )
  })

  it('renders card content', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Course</CardTitle>
          <CardDescription>Details</CardDescription>
        </CardHeader>
        <CardContent>Body</CardContent>
      </Card>,
    )

    expect(screen.getByText('Course')).toBeInTheDocument()
    expect(screen.getByText('Details')).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('keeps content surfaces opaque', () => {
    render(
      <Card>
        <CardContent>Body</CardContent>
      </Card>,
    )

    const card = screen.getByText('Body').closest('[data-slot="card"]')
    expect(card).not.toBeNull()
    expect(card).not.toHaveClass('glass')
  })

  it('opens a dialog with an accessible title', () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Add course</DialogTitle>
          <DialogDescription>Paste a playlist URL.</DialogDescription>
        </DialogContent>
      </Dialog>,
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveClass('glass')
    expect(screen.getByText('Add course')).toBeInTheDocument()
  })

  it('mounts the toast host', () => {
    const { unmount } = render(<Toaster />)

    unmount()
  })

  it('renders dropdown menu content when open', () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Account</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Signed in</DropdownMenuLabel>
          <DropdownMenuItem>Settings</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    )

    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument()
  })

  it('renders a determinate progress bar with a clamped value', () => {
    render(
      <>
        <Progress value={33.3} aria-label="Course progress" />
        <Progress value={150} aria-label="Overflow" />
      </>,
    )

    const bar = screen.getByRole('progressbar', { name: 'Course progress' })
    expect(bar).toHaveAttribute('value', '33')
    expect(bar).toHaveAttribute('max', '100')
    expect(
      screen.getByRole('progressbar', { name: 'Overflow' }),
    ).toHaveAttribute('value', '100')
  })
})
