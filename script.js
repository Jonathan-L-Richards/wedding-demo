import { lookupHousehold } from './rsvpApi.js';

const form = document.getElementById('lookup-form');
const inviteCodeInput = document.getElementById('invite-code-input');
const message = document.getElementById('lookup-message');
const rsvpResponseContainer = document.getElementById('rsvp-response-container');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.textContent = 'Looking up your invite...';
  console.log(inviteCodeInput.value);

  try {
    const household = await lookupHousehold(inviteCodeInput.value);

    if (!household) {
      message.textContent = 'We could not find an invite with that code. Please double-check and try again.';
      return;
    }

    // Success: household contains { household_id, household_name, guests: [...] }
    message.textContent = `Welcome, ${household.household_name}!`;
    console.log(household.guests);

    const responseForm = document.createElement('form');

    for (const guest of Array.from(household.guests)) {
        const guestInputContainer = document.createElement('div');
        guestP.textContent = guest.first_name + ' ' + guest.last_name;
        responseForm.appendChild(guestInputContainer);

    }
    let rsvpSubmitButton = document.createElement('button');
    rsvpSubmitButton.textContent = 'Submit RSVP';
    rsvpSubmitButton.type = 'submit'
    responseForm.appendChild(rsvpSubmitButton)
    rsvpResponseContainer.appendChild(responseForm)

  } catch (err) {
    console.error('Lookup failed:', err);
    message.textContent = 'Something went wrong while looking up your invite.';
  }
});