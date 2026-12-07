import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ReadingForm from '../src/components/ReadingForm.jsx';

function setup(onSave = vi.fn()) {
  render(<ReadingForm onSave={onSave} />);
  const user = userEvent.setup();
  const input = screen.getByLabelText(/glucose/i);
  const submit = () => user.click(screen.getByRole('button', { name: 'Add reading' }));
  return { user, input, submit, onSave };
}

describe('ReadingForm', () => {
  it('asks for a value', async () => {
    const { submit, onSave } = setup();
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it.each(['39', '601', '99.5', 'abc'])('rejects %s', async (value) => {
    const { user, input, submit, onSave } = setup();
    await user.type(input, value);
    await submit();
    expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('saves a valid reading and clears the value', async () => {
    const { user, input, submit, onSave } = setup();
    await user.type(input, '120');
    await submit();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ slot: 'fasting', value: 120 }));
    expect(input).toHaveValue('');
  });

  it('shows the message returned by the server', async () => {
    const message = 'You already have an After lunch reading for this date.';
    const { user, input, submit } = setup(vi.fn().mockRejectedValue(new Error(message)));
    await user.type(input, '120');
    await submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });
});
