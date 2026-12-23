import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { UndoBar } from '../../src/app/UndoBar.tsx'
import { UNDO_FOR_MS, UndoProvider, useUndo } from '../../src/state/UndoContext.tsx'

function Deleter({ name }: { name: string }) {
  const { offerUndo } = useUndo()
  return <button type="button" onClick={() => offerUndo(`Deleted ${name}`, async () => {})}>delete {name}</button>
}
const show = () => render(<UndoProvider><Deleter name="Tea" /><Deleter name="Rent" /><UndoBar /></UndoProvider>)

describe('the Undo offer', () => {
  it('goes away by itself after a while, counted from the latest delete', () => {
    vi.useFakeTimers()
    try {
      show()
      fireEvent.click(screen.getByText('delete Tea'))
      act(() => { vi.advanceTimersByTime(UNDO_FOR_MS - 1) })
      expect(screen.getByText('Deleted Tea')).toBeVisible()
      fireEvent.click(screen.getByText('delete Rent'))
      act(() => { vi.advanceTimersByTime(UNDO_FOR_MS - 1) })
      expect(screen.getByText('Deleted Rent')).toBeVisible()
      act(() => { vi.advanceTimersByTime(1) })
      expect(screen.queryByText(/^Deleted/)).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('can be dismissed', () => {
    show()
    fireEvent.click(screen.getByText('delete Tea'))
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByText('Deleted Tea')).toBeNull()
  })
})
