import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Counter from './Counter';

describe('Counter component', () => {
  it('renders the initial count', () => {
    render(<Counter initialCount={5} />);
    expect(screen.getByText('Counter demo: 5')).toBeInTheDocument();
  });

  it('increments the count', () => {
    render(<Counter initialCount={0} />);
    fireEvent.click(screen.getByText('Increment'));
    expect(screen.getByText('Counter demo: 1')).toBeInTheDocument();
  });

  it('decrements the count', () => {
    render(<Counter initialCount={5} />);
    fireEvent.click(screen.getByText('Decrement'));
    expect(screen.getByText('Counter demo: 4')).toBeInTheDocument();
  });
});
