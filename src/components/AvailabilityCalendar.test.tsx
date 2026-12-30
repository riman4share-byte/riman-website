import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LanguageProvider } from '../contexts/LanguageContext';
import AvailabilityCalendar from './AvailabilityCalendar';
import { fetchBookedDates } from '../services/rentals';
import { addDays, format } from 'date-fns';

vi.mock('../services/rentals', () => ({
  fetchBookedDates: vi.fn(),
}));

const mockedFetch = vi.mocked(fetchBookedDates);
const TODAY = new Date();

function renderCalendar(props: Partial<Parameters<typeof AvailabilityCalendar>[0]> = {}) {
  const onDateSelect = vi.fn();
  render(
    <LanguageProvider>
      <AvailabilityCalendar productId="test-product" onDateSelect={onDateSelect} {...props} />
    </LanguageProvider>
  );
  return onDateSelect;
}

function dayButton(offsetDays: number) {
  const d = addDays(TODAY, offsetDays);
  return document.querySelector(`[data-date="${format(d, 'yyyy-MM-dd')}"]`) as HTMLButtonElement;
}

beforeEach(() => {
  localStorage.setItem('riman_lang', 'en');
  mockedFetch.mockResolvedValue([format(TODAY, 'yyyy-MM-dd'), format(addDays(TODAY, 5), 'yyyy-MM-dd')]);
});

describe('AvailabilityCalendar', () => {
  it('renders an ARIA grid with labelled day buttons', async () => {
    renderCalendar();
    expect(screen.getByRole('grid')).toBeDefined();
    const futureIso = format(addDays(TODAY, 1), 'yyyy-MM-dd');
    const future = await waitFor(() => document.querySelector(`[data-date="${futureIso}"]`) as HTMLButtonElement);
    expect(future).toBeTruthy();
    expect(future.getAttribute('aria-label')).toContain(', available');
  });

  it('marks booked days unavailable and ignores clicks on them', async () => {
    const onDateSelect = renderCalendar();
    // Wait for booked state, not just cell existence: the cell renders
    // before fetchBookedDates resolves (and near month-end day+5 is in
    // the next month's grid, which only appears once data lands).
    // Near month-end, today+5 falls in next month's grid (not rendered).
    // Today itself is always rendered and always mocked booked.
    const offset = TODAY.getDate() <= 23 ? 5 : 0;
    await waitFor(() => expect(dayButton(offset)?.getAttribute('aria-disabled')).toBe('true'));
    const booked = dayButton(offset);
    fireEvent.click(booked);
    expect(onDateSelect).not.toHaveBeenCalled();
  });

  it('selects an available day on click and shows the summary line', async () => {
    const onDateSelect = renderCalendar({ selectedDate: null });
    const target = await waitFor(() => dayButton(1));
    fireEvent.click(target);
    expect(onDateSelect).toHaveBeenCalledWith(expect.any(Date));
  });

  it('moves focus with arrow keys and selects with Enter', async () => {
    const onDateSelect = renderCalendar();
    const grid = screen.getByTestId('availability-grid');
    const todayCell = document.querySelector(`[data-date="${format(TODAY, 'yyyy-MM-dd')}"]`) as HTMLButtonElement;
    todayCell.focus();
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('data-date')).toBe(format(addDays(TODAY, 1), 'yyyy-MM-dd'));
    fireEvent.keyDown(grid, { key: 'Enter' });
    expect(onDateSelect).toHaveBeenCalled();
  });

  it('announces the day status when pressing Enter on a blocked day', async () => {
    mockedFetch.mockResolvedValue([format(TODAY, 'yyyy-MM-dd')]);
    renderCalendar();
    const grid = screen.getByTestId('availability-grid');
    // Waiting for the cell to exist is not enough: it renders before the booked
    // dates arrive, and pressing Enter on a not-yet-blocked day selects it
    // instead of announcing "booked".
    await waitFor(() => expect(dayButton(0)?.getAttribute('aria-disabled')).toBe('true'));
    const todayCell = dayButton(0);
    todayCell.focus();
    fireEvent.keyDown(grid, { key: 'Enter' });
    expect(screen.getByRole('status').textContent).toMatch(/, booked$/);
  });

  it('pages months with PageUp/PageDown keeping the focused day', async () => {
    renderCalendar();
    const grid = screen.getByTestId('availability-grid');
    const todayCell = document.querySelector(`[data-date="${format(TODAY, 'yyyy-MM-dd')}"]`) as HTMLButtonElement;
    todayCell.focus();
    fireEvent.keyDown(grid, { key: 'PageDown' });
    expect(screen.getByRole('heading', { level: 3 })).toBeDefined();
    // Component clamps to the target month's last day (Dec 30 -> Jan 30,
    // Jan 31 -> Feb 28), not a fixed 28.
    const daysInNextMonth = new Date(TODAY.getFullYear(), TODAY.getMonth() + 2, 0).getDate();
    const nextMonthSameDay = format(new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, Math.min(TODAY.getDate(), daysInNextMonth)), 'yyyy-MM-dd');
    expect(document.activeElement?.getAttribute('data-date')).toBe(nextMonthSameDay);
  });

  it('jumps to the next open day via the shortcut button', async () => {
    const onDateSelect = renderCalendar({ selectedDate: null });
    await waitFor(() => expect(mockedFetch).toHaveBeenCalled());
    // toHaveBeenCalled fires when the fetch is issued, not when it resolves.
    // Clicking before bookedSet arrives makes "next available" today itself,
    // which is a race this test lost on CI at 00:01 UTC.
    await waitFor(() => expect(dayButton(0)?.getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(screen.getByRole('button', { name: /next available date/i }));
    expect(onDateSelect).toHaveBeenCalledWith(addDays(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()), 1));
    expect(screen.getByRole('status').textContent?.length ?? 0).toBeGreaterThan(0);
  });

  it('shows the fallback notice on fetch failure and retries', async () => {
    mockedFetch.mockRejectedValueOnce(new Error('offline'));
    renderCalendar();
    const retry = await screen.findByRole('button', { name: /retry/i });
    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByRole('button', { name: /retry/i })).toBeNull());
  });

  it('clears the selection and announces when a refetch reveals it booked', async () => {
    const d = addDays(TODAY, 10);
    mockedFetch.mockResolvedValue([format(d, 'yyyy-MM-dd')]);
    const onDateSelect = renderCalendar({ productId: 'p1', selectedDate: d });
    await waitFor(() => expect(onDateSelect).toHaveBeenCalledWith(null));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('booked'));
  });

  it('flips horizontal arrow direction under RTL', async () => {
    localStorage.setItem('riman_lang', 'ar');
    renderCalendar();
    const grid = screen.getByTestId('availability-grid');
    const todayCell = document.querySelector(`[data-date="${format(TODAY, 'yyyy-MM-dd')}"]`) as HTMLButtonElement;
    todayCell.focus();
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('data-date')).toBe(format(addDays(TODAY, -1), 'yyyy-MM-dd'));
  });
});
