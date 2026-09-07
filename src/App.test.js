import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the couple names in the hero section', () => {
  render(<App />);
  const heading = screen.getByRole('heading', { name: /majo & adrián/i, level: 1 });
  expect(heading).toBeInTheDocument();
});
