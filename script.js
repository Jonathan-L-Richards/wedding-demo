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

const isAttending = (guest, container) => {
  if (guest.rsvp_status === "Attending") {
    const meal = mealTemp.content.cloneNode(true);
    if (guest.meal_choice) {
      const mealSelect = meal.querySelector('.meal-choice');
      mealSelect.value = guest.meal_choice;
    }
  }
}
//Make Classes for Primary and Plus one guests!!!!!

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
  }

  nameHTML() {
    let name;
    if (this.isPlusOne) {
      name = plusOneNameTemp.content.cloneNode(true);
      const firstNameInput = name.querySelector('.plus-one-first-name');
      const lastNameInput = name.querySelector('.plus-one-last-name-input');
      firstNameInput.value = this?.firstName ?? '';
      lastNameInput.value = this?.lastName ?? '';

    } else {
      name = primaryNameTemp.content.cloneNode(true);
      let h3 = name.querySelector('h3');
      h3.textContent = this.firstName + ' ' + this.lastName;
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
      return error('This guest is not allowed a plus one.');
    }

    const plusOne = new Guest({
      guest_id: `${this.guestId}-P1`,
      first_name: null,
      last_name: null,
      is_plus_one: true,
      meal_choice: null,
      rsvp_status: "Accepted",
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
    this.container.append(this.nameHTML(), this.rsvpHTML(), this.mealHTML());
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

    const responseForm = document.createElement('form');

    for (const originalGuest of household.guests) {
      /*const guestInputContainer = document.createElement('div');
      const guestP = document.createElement('p')
      guestP.textContent = guest.first_name + ' ' + guest.last_name;
      guestInputContainer.appendChild(guestP);
      responseForm.appendChild(guestInputContainer);*/

      /*const container = document.createElement('div');
      container.classList.add('guest-container');
      let name;
      console.log(guest.is_plus_one);
      if (guest.is_plus_one) {
        name = plusOneNameTemp.content.cloneNode(true);
      } else {
        name = primaryNameTemp.content.cloneNode(true);
        let h3 = name.querySelector('h3');
        h3.textContent = guest.first_name + ' ' + guest.last_name;
      };
      const rsvp = rsvpTemp.content.cloneNode(true);
      if (guest.rsvp_status !== "Pending") {
        const rsvpSelect = rsvp.querySelector('.rsvp-select');
        rsvpSelect.value = guest.rsvp_status;
      }

      const meal = mealTemp.content.cloneNode(true);
      container.append(name, rsvp, meal);
      responseForm.append(container)*/

      const guest = new Guest({...originalGuest});
      guest.addToContainer();
      guests.push(guest);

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