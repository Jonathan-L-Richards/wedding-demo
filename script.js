import { lookupHousehold } from './rsvpApi.js';

const form = document.getElementById('lookup-form');
const inviteCodeInput = document.getElementById('invite-code-input');
const message = document.getElementById('lookup-message');
const rsvpResponseContainer = document.getElementById('rsvp-response-container');
const rsvpTemp = document.getElementById('rsvp-template');
const primaryNameTemp = document.getElementById('primary-name-template');
const plusOneNameTemp = document.getElementById('plus-one-name-template');
const mealTemp = document.getElementById('meal-template');
let household;
let guests = [];
let responseForm;

class Guest {
  constructor(guest) {
    ({
      guest_id: this.guestId,
      first_name: this.firstName,
      last_name: this.lastName,
      is_plus_one: this.isPlusOne,
      meal_choice: this.mealChoice,
      rsvp_status: this.rsvpStatus,
      dietary_notes: this.dietaryNotes,
      allows_plus_one: this.allowsPlusOne,
      plus_one_of_guest_id: this.plusOneOfGuestId
    } = guest);

    this.parent = rsvpResponseContainer;
    this.container = document.createElement('div');
    this.container.classList.add('guest-container');
    this.container.id = this.guestId;
  }

  nameHTML() {
    let name;
    if (this.isPlusOne) {
      name = plusOneNameTemp.content.cloneNode(true);
      const firstNameInput = name.querySelector('.plus-one-first-name');
      const lastNameInput = name.querySelector('.plus-one-last-name');
      firstNameInput.value = this?.firstName ?? '';
      lastNameInput.value = this?.lastName ?? '';

    } else {
      name = primaryNameTemp.content.cloneNode(true);
      let h3 = name.querySelector('h3');
      h3.textContent = this.firstName + ' ' + this.lastName;
      if (this.allowsPlusOne) {
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        const label = document.createElement('label');
        const labelText = document.createElement('span');
        labelText.classList.add('label-text', 'checkbox-label');
        labelText.textContent = 'I am bringing a plus-one';
        checkbox.dataset.guestId = this.guestId;
        label.append(labelText, checkbox);
        name.append(label);
      }
    };
    this.name = name;
    return name
  }

  rsvpHTML() {
    const rsvp = rsvpTemp.content.cloneNode(true);
    if (this.rsvpStatus !== "Pending") {
      const rsvpSelect = rsvp.querySelector('.rsvp-select');
      rsvpSelect.value = this?.rsvpStatus ?? '';
    }
    this.rsvp = rsvp;
    return rsvp
  }

  addPlusOne() {
    if (!this.allowsPlusOne || this.isPlusOne) {
      throw new Error('This guest is not allowed a plus one.');
      return
    }

    const plusOne = new Guest({
      guest_id: `${this.guestId}-P1`,
      first_name: null,
      last_name: null,
      is_plus_one: true,
      meal_choice: null,
      rsvp_status: "Attending",
      dietary_notes: '',
      allows_plus_one: false,
      plus_one_of_guest_id: this.guestId
    });

    return plusOne
  }

  mealHTML() {
    const meal = mealTemp.content.cloneNode(true);
    if (this.rsvpStatus !== "Pending") {
      const mealChoiceInput = meal.querySelector('.meal-choice');
      const dietaryNotes = meal.querySelector('.dietary-notes');
      mealChoiceInput.value = this?.mealChoice ?? '';
      dietaryNotes.value = this?.dietaryNotes ?? '';
    }
    this.meal = meal;
    return meal
  }

  addToContainer() {
    this.container.replaceChildren();
    this.container.append(this?.name ?? this.nameHTML(), this?.rsvp ?? this.rsvpHTML(), this?.meal ?? this.mealHTML());
  }
}

form.addEventListener('submit', async (event) => {
  rsvpResponseContainer.replaceChildren();
  guests = [];
  event.preventDefault();
  message.textContent = 'Looking up your invite...';
  console.log(inviteCodeInput.value);

  try {
    household = await lookupHousehold(inviteCodeInput.value);

    if (!household) {
      message.textContent = 'We could not find an invite with that code. Please double-check and try again.';
      return;
    }

    // Success: household contains { household_id, household_name, guests: [...] }
    message.textContent = `Welcome, ${household.household_name}!`;
    console.log(JSON.stringify(household, null, 2));

    responseForm = document.createElement('form');

    for (const originalGuest of household.guests) {
      const guest = new Guest({ ...originalGuest });
      console.log(guest.firstName)
      guest.addToContainer();
      rsvpResponseContainer.append(guest.container);
      guests.push(guest);
    }

    let rsvpSubmitButton = document.createElement('button');
    rsvpSubmitButton.textContent = 'Submit RSVP';
    rsvpSubmitButton.type = 'submit';
    responseForm.appendChild(rsvpSubmitButton);
    rsvpResponseContainer.appendChild(responseForm);
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');

    for (const checkbox of checkboxes) {
      checkbox.addEventListener('input', (e) => {
        const guest = guests.find((g) => g.guestId === checkbox.dataset.guestId);
        const index = guests.indexOf(guest);
        if (e.target.checked) {
          const plusOne = guest.addPlusOne();
          guests.splice(index + 1, 0, plusOne);
          plusOne.addToContainer();
          guest.container.after(plusOne.container);
        } else {
          const [plusOne] = guests.splice(index + 1, 1);
          plusOne.container.remove();
        }
      })
    }

  } catch (err) {
    console.error('Lookup failed:', err);
    message.textContent = 'Something went wrong while looking up your invite.';
  }
});

responseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
})